import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkFeatureFrameBody } from "./humanTrunkFeatureFrameBody";
import { humanTrunkFeatureFrameCreate } from "./humanTrunkFeatureFrameCreate";
import { humanTrunkFeatureFrameLocal } from "./humanTrunkFeatureFrameLocal";

test("Feature frame local coordinates of an axis-aligned frame are offsets", () => {
  const f: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanTrunkFeatureFrameCreate(
    [10, 20, 30],
    [1, 0, 0],
  );
  // lateral +Z, up +Y, axis +X.
  assert.deepEqual(humanTrunkFeatureFrameLocal(f, [13, 25, 37]), [7, 5, 3]);
});

test("Feature frame local coordinates invert its body point", () => {
  const f: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanTrunkFeatureFrameCreate(
    [3, -4, 8],
    [1, 2, -2],
  );
  const local: AutoMovieVector3Tuple = humanTrunkFeatureFrameLocal(f, [-6, 11, 2.5]);
  const back: AutoMovieVector3Tuple = humanTrunkFeatureFrameBody(f, ...local);
  for (const [k, v] of [-6, 11, 2.5].entries()) assert.ok(Math.abs(back[k]! - v) < 1e-12);
});
