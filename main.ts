// Entry point for the Boost X daily entry.
//
// The competition scores the X posts named in POSTS.json. This program's
// only job is to validate that list and copy it, byte for byte in meaning,
// into the output directory the grader inspects. It uses nothing beyond
// the Node standard library and touches no network.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type PostList = { posts: string[] };

const POST_URL = /^https:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function loadPosts(dir: string): string[] {
  const text = readFileSync(join(dir, "POSTS.json"), "utf8");
  const data = JSON.parse(text) as Partial<PostList>;
  if (!Array.isArray(data.posts)) {
    throw new Error("POSTS.json: expected an object with a posts array");
  }
  return data.posts;
}

function checkPosts(posts: string[]): void {
  if (posts.length === 0 || posts.length > 4) {
    throw new Error(`POSTS.json: expected 1 to 4 posts, got ${posts.length}`);
  }
  const seenIds = new Set<string>();
  let handle: string | null = null;
  for (const post of posts) {
    const match = typeof post === "string" ? POST_URL.exec(post) : null;
    if (!match) {
      throw new Error(`POSTS.json: not an X post address: ${String(post)}`);
    }
    const [, postHandle, statusId] = match;
    if (handle === null) {
      handle = postHandle.toLowerCase();
    } else if (postHandle.toLowerCase() !== handle) {
      throw new Error("POSTS.json: every post must come from one X account");
    }
    if (seenIds.has(statusId)) {
      throw new Error(`POSTS.json: status ${statusId} is listed twice`);
    }
    seenIds.add(statusId);
  }
}

function main(): void {
  const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const posts = loadPosts(botDir);
  checkPosts(posts);
  mkdirSync(outputDir, { recursive: true });
  const target = join(outputDir, "POSTS.json");
  // Declared order is preserved: the house reads the list as written.
  writeFileSync(target, JSON.stringify({ posts }, null, 2) + "\n", { encoding: "utf8", flag: "w" });
  console.log(`boost-x: validated ${posts.length} post(s), wrote ${target}`);
}

main();
