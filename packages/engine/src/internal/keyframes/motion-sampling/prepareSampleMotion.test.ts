import type { IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISegmentCursor } from "./ISegmentCursor";
import { prepareSampleMotion } from "./prepareSampleMotion";

function key(time: number, flexion: number, intensity: number): IAutoMovieKeyframe {
  return {
    time,
    easing: "linear",
    bezier: null,
    expression: { preset: "happy", intensity, blendshapes: null },
    pose: { skeleton: "stale", root: null, joints: [{ bone: "neck", flexion, abduction: null, twist: null }] },
  };
}

describe("prepareSampleMotion", () => {
  const motion: IAutoMovieMotion = {
    id: "nod",
    skeleton: "human",
    duration: 4,
    loop: "none",
    keyframes: [key(0, 0, 0), key(4, 8, 1)],
  };

  test("samples the pose and the expression at one second", () => {
    assert.deepEqual(prepareSampleMotion(motion)(1), {
      pose: { skeleton: "human", root: null, joints: [{ bone: "neck", flexion: 2, abduction: null, twist: null }] },
      expression: { preset: "happy", intensity: 0.25, blendshapes: null },
    });
  });

  test("holds the last key past the end of an unlooped clip", () => {
    const held = prepareSampleMotion(motion)(9);
    assert.equal(held.pose.joints[0]!.flexion, 8);
    assert.equal(held.expression, motion.keyframes[1]!.expression);
  });

  test("refuses a motion with no keys", () => {
    assert.throws(() => prepareSampleMotion({ ...motion, keyframes: [] }), {
      message: 'motion "nod" must have keyframes to sample',
    });
  });

  test("stays bit-exact with a caller-owned cursor across monotone, reversed, shuffled, exact, and looped reads (#4698)", () => {
    const keyframes: IAutoMovieKeyframe[] = Array.from(
      { length: 16 },
      (_, i: number): IAutoMovieKeyframe => key(i * 0.5, i * 0.25, i / 15),
    );
    for (const loop of ["none", "repeat", "mirror"] as const) {
      const clip: IAutoMovieMotion = {
        id: `nod-${loop}`,
        skeleton: "human",
        duration: 7.5,
        loop,
        keyframes,
      };
      const sample = prepareSampleMotion(clip);
      const forward: number[] = [-1, 0, 0.25, 0.5, 1.1, 3.5, 5.75, 7.5, 9.25, 12.1];
      const times: number[] = [
        ...forward,
        ...forward.slice().reverse(),
        3.5,
        3.5,
        0.1,
        7.4,
        1.5,
        6.25,
      ];
      const cursor: ISegmentCursor = { segment: 0 };
      for (const t of times)
        assert.deepEqual(
          sample(t, cursor),
          sample(t),
          `${loop} at ${t}`,
        );
    }
  });
});
