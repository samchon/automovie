import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { writeSweepVolumeChanges } from "./writeSweepVolumeChanges";

describe("writeSweepVolumeChanges", () => {
  test("writes the origin, x-axis and y-axis changes across each step's half frames", () => {
    // One step: frames at its start (0), middle (12) and end (24).
    const frames: Float64Array = new Float64Array(36);
    frames.set([0, 0, 0, 1, 0, 0, 0, 1, 0], 0);
    frames.set([0, 0, 1], 12 + 9);
    frames.set([0, 0, 2, 1, 0, 0.5, 0, 1, -1], 24);
    const out: Float64Array = new Float64Array(3);
    writeSweepVolumeChanges(frames, out);
    assert.deepEqual([...out], [2, 0.5, -1]);
  });

  test("shares each step's end frame with the next step's start", () => {
    // Two steps over five frames, an origin rising 1 m per frame along z.
    const frames: Float64Array = new Float64Array(60);
    for (let f: number = 0; f < 5; ++f) {
      frames[12 * f + 2] = f;
      frames[12 * f + 11] = 1;
    }
    const out: Float64Array = new Float64Array(6);
    writeSweepVolumeChanges(frames, out);
    assert.deepEqual([...out], [2, 0, 0, 2, 0, 0]);
  });
});
