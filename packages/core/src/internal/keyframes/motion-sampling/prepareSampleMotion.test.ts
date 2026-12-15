import { nclose } from "@automovie/config";
import type {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertSparseKeyIndexes } from "../../test/engine/motion/assertSparseKeyIndexes";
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

  test("keeps a sparse key intact across interleaved seeks and mirror turns", () => {
    // glTF 2.0, Computing Interpolated Values, uses the stored value at a key.
    // In this clip only the final key sets a jaw weight and a neck angle.
    const rest: IAutoMovieKeyframe = {
      ...key(1, 0, 0),
      pose: { skeleton: "human", root: null, joints: [] },
      expression: null,
    };
    const end: IAutoMovieKeyframe = key(4, 12, 1);
    end.expression!.blendshapes = [{ channel: "jawOpen", weight: 0.5 }];
    const sample: ReturnType<typeof prepareSampleMotion> = prepareSampleMotion({
      ...motion,
      loop: "mirror",
      keyframes: [{ ...rest, time: 0 }, rest, end],
    });
    const forward: ISegmentCursor = { segment: 0 };
    const reverse: ISegmentCursor = { segment: 0 };
    for (const [cursor, t] of [
      [forward, 1],
      [reverse, 7],
      [forward, 1],
      [reverse, 9],
    ] as const) {
      const still: IAutoMovieMotionSample = sample(t, cursor);
      assert.equal(cursor.segment, 1);
      assert.equal(still.expression, null);
      assert.equal(still.pose.joints.length, 0);
      // 5.5 s reflects to 2.5 s, halfway through the three-second ramp.
      const half: IAutoMovieMotionSample = sample(5.5, reverse);
      assert.ok(nclose(half.pose.joints[0]!.flexion!, 6, 1e-15));
      assert.ok(nclose(half.expression!.blendshapes![0]!.weight, 0.25, 1e-15));
      assert.equal(sample(0.5, forward).expression, null);
      assert.equal(forward.segment, 0);
      assert.equal(reverse.segment, 1);
    }
  });

  test("indexes each participating key once while preserving its output, expressions and endpoint ownership", () => {
    assertSparseKeyIndexes((clip: IAutoMovieMotion) => prepareSampleMotion(clip), true);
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
