import type { IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { scaleMotionClipTime } from "./scaleMotionClipTime";

function key(time: number): IAutoMovieKeyframe {
  return { time, pose: { skeleton: "rig", root: null, joints: [] }, expression: null, easing: "linear", bezier: null };
}

const CLIP: IAutoMovieMotion = {
  id: "walk",
  skeleton: "rig",
  duration: 2,
  loop: "repeat",
  keyframes: [key(0), key(0.5), key(2)],
  gaitCycle: { period: 1, phaseAt: 0.25 },
};

describe("scaleMotionClipTime", () => {
  test("scales the duration, every key time and the gait clock by one factor", () => {
    const scaled = scaleMotionClipTime(CLIP, 1.5);
    assert.deepEqual(scaled, {
      ...CLIP,
      duration: 3,
      keyframes: [key(0), key(0.75), key(3)],
      gaitCycle: { period: 1.5, phaseAt: 0.375 },
    });
    assert.equal(CLIP.duration, 2);
    assert.equal(CLIP.keyframes[1]!.time, 0.5);
  });

  test("keeps an absent or null gait clock as it was", () => {
    const { gaitCycle: _, ...plain } = CLIP;
    assert.equal("gaitCycle" in scaleMotionClipTime(plain, 2), false);
    assert.equal(scaleMotionClipTime({ ...CLIP, gaitCycle: null }, 2).gaitCycle, null);
  });
});
