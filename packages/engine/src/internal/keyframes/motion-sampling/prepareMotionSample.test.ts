import type { IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionSample } from "./prepareMotionSample";

describe("prepareMotionSample", () => {
  test("reads a key's pose under the motion's skeleton with its own expression", () => {
    const key: IAutoMovieKeyframe = {
      time: 0,
      easing: "linear",
      bezier: null,
      expression: { preset: "happy", intensity: 0.5, blendshapes: null },
      pose: { skeleton: "stale", root: null, joints: [] },
    };
    const motion: IAutoMovieMotion = { id: "smile", skeleton: "human", duration: 0, loop: "none", keyframes: [key] };
    const sample = prepareMotionSample(motion)(key);
    assert.deepEqual(sample.pose, { skeleton: "human", root: null, joints: [] });
    assert.equal(sample.expression, key.expression);
  });
});
