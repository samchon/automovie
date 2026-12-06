import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frame } from "./frame";

describe("frame", (): void => {
  test("places a global frame at its exact second on the timeline's rate", (): void => {
    assert.deepEqual(frame({ fps: 24 }, 36, []), { globalFrame: 36, timelineFrame: 36, timeSeconds: 1.5, layers: [] });
  });

  test("uses the exact NTSC fraction, not the rounded fps", (): void => {
    const rate = { numerator: 30_000, denominator: 1_001 };
    assert.equal(frame({ fps: 30_000 / 1_001, frameRate: rate }, 30_000, []).timeSeconds, 1_001);
  });

  test("keeps the caller's layer list", (): void => {
    const layers: [] = [];
    assert.equal(frame({ fps: 24 }, 0, layers).layers, layers);
  });
});
