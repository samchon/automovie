import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { reachSurfaceCell } from "./reachSurfaceCell";

describe("reachSurfaceCell", () => {
  test("reaches the step's size on both sides of an interior sample", () => {
    assert.deepEqual(reachSurfaceCell(0.25, false, false), [0.25, 0.25]);
  });

  test("leaves the side beyond an end unbounded", () => {
    assert.deepEqual(reachSurfaceCell(0.25, true, false), [Infinity, 0.25]);
    assert.deepEqual(reachSurfaceCell(0.25, false, true), [0.25, Infinity]);
  });

  test("swaps below and above for a step that runs backward", () => {
    // Walking toward smaller values, the first sample's open side is above.
    assert.deepEqual(reachSurfaceCell(-0.25, true, false), [0.25, Infinity]);
    assert.deepEqual(reachSurfaceCell(-0.25, false, true), [Infinity, 0.25]);
  });

  test("reaches nothing along an axis the edge does not move on", () => {
    assert.deepEqual(reachSurfaceCell(0, false, false), [Infinity, Infinity]);
  });
});
