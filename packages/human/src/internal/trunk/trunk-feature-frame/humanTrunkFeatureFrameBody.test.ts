import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkFeatureFrameBody } from "./humanTrunkFeatureFrameBody";

test("Feature frame body point sums the origin and the scaled axes", () => {
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame = {
    origin: [1, 2, 3],
    lateral: [0, 0, -1],
    up: [0, 1, 0],
    axis: [-1, 0, 0],
  };
  assert.deepEqual(humanTrunkFeatureFrameBody(frame, 4, 5, 6), [-5, 7, -1]);
  assert.deepEqual(humanTrunkFeatureFrameBody(frame, 0, 0, 0), [1, 2, 3]);
});

test("Feature frame body point preserves distances in an orthonormal frame", () => {
  const h: number = Math.SQRT1_2;
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame = {
    origin: [0, 0, 0],
    lateral: [h, 0, h],
    up: [0, 1, 0],
    axis: [h, 0, -h],
  };
  const p: AutoMovieVector3Tuple = humanTrunkFeatureFrameBody(frame, 3, 4, 12);
  assert.ok(Math.abs(Math.hypot(...p) - 13) < 1e-12);
});
