import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readSweepVolumeScales } from "./readSweepVolumeScales";

describe("readSweepVolumeScales", () => {
  test("reads the scale at the midpoint of each equal step", () => {
    const out: Float64Array = new Float64Array(4);
    readSweepVolumeScales((u: number): number => 10 * u, out);
    assert.deepEqual([...out], [1.25, 3.75, 6.25, 8.75]);
  });
});
