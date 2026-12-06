import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { summarizeCompiledSlotRange } from "./summarizeCompiledSlotRange";

describe("summarizeCompiledSlotRange", () => {
  test("summarizes only the slots of [start, start + count)", () => {
    const read: number[] = [];
    const summary = summarizeCompiledSlotRange(2, 3, (slot: number) => {
      read.push(slot);
      return { x: slot, y: 1, z: 0 };
    });
    assert.deepEqual(read, [2, 3, 4]);
    assert.deepEqual(summary.bounds, { min: { x: 2, y: 1, z: 0 }, max: { x: 4, y: 1, z: 0 } });
    assert.ok(Math.abs(summary.centroid.x - 3) < 1e-15);
  });
});
