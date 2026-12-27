import assert from "node:assert/strict";
import * as path from "node:path";
import { test } from "vitest";

import { hashChanges } from "./hashChanges";

test("changed runtime hashes keep Git order, missing paths and the read limit", async () => {
  for (const count of [8, 17]) {
    const files = Array.from({ length: count }, (_, index) => String(index));
    let active = 0;
    let peak = 0;
    const rows = await hashChanges("checkout", files, async (name) => {
      peak = Math.max(peak, ++active);
      const file = path.basename(name);
      if (file === "0") await Promise.resolve();
      await Promise.resolve();
      --active;
      return file === "1" ? null : name;
    });
    assert.equal(peak, 4);
    assert.equal(active, 0);
    assert.deepEqual(rows, files.map((file) => [file, file === "1" ? null : path.join("checkout", file)]));
  }
});

test("a failed read drains its group without admitting later changes", async () => {
  const reads: string[] = [];
  let finished = 0;
  const failure = new Error("unreadable");
  await assert.rejects(hashChanges(".", ["a", "b", "c", "d", "e"], async (name) => {
    reads.push(name);
    if (name === "a") throw failure;
    await Promise.resolve();
    ++finished;
    return name;
  }), failure);
  assert.deepEqual(reads, ["a", "b", "c", "d"]);
  assert.equal(finished, 3);
});
