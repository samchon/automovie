import type { IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
});
