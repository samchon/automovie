import type { IAutoMovieExpression, IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareInterpolateKeys } from "./prepareInterpolateKeys";

function key(time: number, flexion: number, expression: IAutoMovieExpression | null): IAutoMovieKeyframe {
  return {
    time,
    easing: "linear",
    bezier: null,
    expression,
    pose: {
      skeleton: "stale",
      root: null,
      joints: [{ bone: "neck", flexion, abduction: null, twist: null }],
    },
  };
}

describe("prepareInterpolateKeys", () => {
  test("lerps the pose and ramps the expression together", () => {
    const keys = [key(0, 0, null), key(1, 8, { preset: "happy", intensity: 1, blendshapes: null })];
    const motion: IAutoMovieMotion = { id: "nod", skeleton: "human", duration: 1, loop: "none", keyframes: keys };
    assert.deepEqual(prepareInterpolateKeys(motion)(keys[0]!, keys[1]!, 0)(0.25), {
      pose: {
        skeleton: "human",
        root: null,
        joints: [{ bone: "neck", flexion: 2, abduction: null, twist: null }],
      },
      expression: { preset: "happy", intensity: 0.25, blendshapes: null },
    });
  });
});
