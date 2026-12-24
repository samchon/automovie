import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionArchive } from "./IMotionArchive";
import { publishMotionArchive } from "./publishMotionArchive";

test("late requests cannot evict newer inspector edits or another entry's shared archive", (): void => {
  const archives: Map<string, IMotionArchive> = new Map();
  const addresses: Map<string, readonly [number, string]> = new Map();
  function publish(entry: string, revision: number, key: string): string {
    return publishMotionArchive(archives, addresses, entry, revision, {
      key, cache: "miss", bytes: Buffer.from(key), identity: null,
    });
  }
  publish("first", 1, "common");
  publish("second", 2, "common");
  publish("first", 4, "edited");
  assert.equal(publish("first", 3, "late"), "edited");
  assert.deepEqual([...archives.keys()], ["common", "edited"]);
  publish("second", 5, "edited");
  assert.deepEqual([...archives.keys()], ["edited"]);
  assert.equal(publish("first", 6, "common"), "common");
  assert.deepEqual([...archives.keys()], ["edited", "common"]);
});
