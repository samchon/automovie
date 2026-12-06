import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { integrateSweepVolume } from "./integrateSweepVolume";

describe("integrateSweepVolume", () => {
  test("integrates area along the origin's advance and first moments along the axes' tilt", () => {
    // One step over three frames of twelve numbers: origin, x, y, normal.
    const frames: Float64Array = new Float64Array(36);
    frames.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], 0);
    frames.set([0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1], 12);
    frames.set([0, 0, 2, 1, 0, 0.5, 0, 1, -1, 0, 0, 1], 24);
    // The origin advances 2 along the middle normal, the x axis tilts 0.5
    // and the y axis -1. At scale 2: 2^2 * pi * 2 + 2^3 * (3 * 0.5 + 5 * -1).
    const volume: number = integrateSweepVolume(
      Float64Array.from([Math.PI, 3, 5]),
      Float64Array.from([2]),
      frames,
    );
    assert.ok(Math.abs(volume - (8 * Math.PI - 28)) <= 1e-12, `${volume}`);
  });

  test("adds each step, sharing a step's end frame with the next step's start", () => {
    // Two steps over five frames rising 0.5 m per frame along z.
    const frames: Float64Array = new Float64Array(60);
    for (let f: number = 0; f < 5; ++f) {
      frames[12 * f + 2] = 0.5 * f;
      frames[12 * f + 11] = 1;
    }
    // Unit-area sections at scales 1 and 2 over 1 m each: 1 + 4.
    const volume: number = integrateSweepVolume(
      Float64Array.from([1, 0, 0, 1, 0, 0]),
      Float64Array.from([1, 2]),
      frames,
    );
    assert.equal(volume, 5);
  });
});
