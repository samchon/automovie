import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieKeyframe, IAutoMovieMotion, IAutoMovieMotionSample } from "@automovie/interface";

import { assertSparseKeyIndexes, createSparseKeyMotion, SPARSE_KEY_JOINTS } from "../../test/engine/motion/assertSparseKeyIndexes";
import { prepareSamplePose } from "./prepareSamplePose";

function key(time: number, flexion: number): IAutoMovieKeyframe {
  return {
    time,
    easing: "easeIn",
    bezier: null,
    expression: null,
    pose: { skeleton: "stale", root: null, joints: [{ bone: "neck", flexion, abduction: null, twist: null }] },
  };
}

describe("prepareSamplePose", () => {
  test("eases between keys and wraps a repeating clip", () => {
    const motion: IAutoMovieMotion = {
      id: "nod",
      skeleton: "human",
      duration: 2,
      loop: "repeat",
      keyframes: [key(0, 0), key(2, 40)],
    };
    const sample = prepareSamplePose(motion);
    // Halfway, ease-in has covered a quarter: 10.
    assert.deepEqual(sample(1), {
      skeleton: "human",
      root: null,
      joints: [{ bone: "neck", flexion: 10, abduction: null, twist: null }],
    });
    assert.equal(sample(3).joints[0]!.flexion, 10);
    assert.equal(sample(0).skeleton, "human");
  });

  test("indexes each participating key once while preserving its output and endpoint ownership", () => {
    assertSparseKeyIndexes((motion: IAutoMovieMotion) => {
      const read = prepareSamplePose(motion);
      return (t: number): IAutoMovieMotionSample => ({ pose: read(t), expression: null });
    }, false);
  });

  test("does not index a singleton key and borrows its pose when sampled", () => {
    const reads: number[] = [0, 0, 0];
    const motion: IAutoMovieMotion = createSparseKeyMotion(reads);
    const read = prepareSamplePose({ ...motion, keyframes: motion.keyframes.slice(0, 1) });
    assert.deepEqual(reads, [0, 0, 0]);
    assert.equal(read(1).joints, SPARSE_KEY_JOINTS[0]);
    assert.deepEqual(reads, [1, 0, 0]);
  });
});
