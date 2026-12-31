import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionArchive } from "./IMotionArchive";
import { publishMotionArchive } from "./publishMotionArchive";

test("Resolve page inputs once per valid entry and count archive owners by key", (): void => {
  const archives: Map<string, IMotionArchive> = new Map();
  const addresses: Map<string, readonly [number, string]> = new Map();
  const owners = new Map<string, number>();
  function publish(entry: string, revision: number, key: string): string {
    return publishMotionArchive(archives, addresses, entry, revision, {
      key, cache: "miss", bytes: Buffer.from(key), identity: null,
    }, owners);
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
  for (const count of [8, 16]) {
    for (let i = 0; i < count; ++i) publish(String(i), count, "common");
    assert.equal(owners.get("common"), count + 1);
    for (let i = 0; i < count; ++i) publish(String(i), count + 1, "edited");
    assert.equal(owners.get("common"), 1);
    assert.equal(owners.get("edited"), count + 1);
  }
});
