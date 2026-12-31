import assert from "node:assert/strict";
import { test } from "vitest";

import { allocateId } from "./allocateId";
import { reserveIds } from "./reserveIds";

test("equal requests take rising suffixes and pass over names that are taken", () => {
  const used = reserveIds(["leg#2", "arm"]);
  assert.deepEqual(
    ["leg", "leg", "leg", "leg", "arm"].map((name) => allocateId(used, name)),
    ["leg", "leg#1", "leg#3", "leg#4", "arm#1"],
  );
  // A suffixed name is a name of its own, with suffixes of its own.
  assert.equal(allocateId(used, "leg#1"), "leg#1#1");
});

test("equal requests probe fewer than twice as many names as they take", () => {
  for (const count of [8, 16]) {
    let probes = 0;
    class Counted extends Map<string, number> {
      public override get(key: string): number | undefined {
        ++probes;
        return super.get(key);
      }
      public override has(key: string): boolean {
        ++probes;
        return super.has(key);
      }
    }
    const used = new Counted();
    const names = Array.from({ length: count }, () => allocateId(used, "solid"));
    assert.equal(new Set(names).size, count);
    // One lookup of the requested name each, and one of the candidate after the first.
    assert.equal(probes, 2 * count - 1);
  }
});
