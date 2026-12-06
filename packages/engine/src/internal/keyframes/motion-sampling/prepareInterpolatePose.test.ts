import type { IAutoMovieKeyframe } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareInterpolatePose } from "./prepareInterpolatePose";

function key(time: number, flexion: number): IAutoMovieKeyframe {
  return {
    time,
    easing: "linear",
    bezier: null,
    expression: null,
    pose: {
      skeleton: "stale",
      root: null,
      joints: [{ bone: "neck", flexion, abduction: null, twist: null }],
    },
  };
}

describe("prepareInterpolatePose", () => {
  test("lerps consecutive segments under the given skeleton", () => {
    const interpolate = prepareInterpolatePose("human");
    const keys = [key(0, 0), key(1, 10), key(2, 30)];
    assert.deepEqual(interpolate(keys[0]!, keys[1]!, 0)(0.5), {
      skeleton: "human",
      root: null,
      joints: [{ bone: "neck", flexion: 5, abduction: null, twist: null }],
    });
    assert.equal(interpolate(keys[1]!, keys[2]!, 1)(0.5).joints[0]!.flexion, 20);
  });
});
