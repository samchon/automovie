import type { IAutoMovieMotionHumanBody, IAutoMoviePose } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareHumanColliderMinima } from "./prepareHumanColliderMinima";
import { prepareHumanColliderPlacementLowest } from "./prepareHumanColliderPlacementLowest";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanColliderPlacementLowest", () => {
  test("returns Infinity for empty segments and matches the whole-profile minimum on standing bones", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const pose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: null,
      joints: [],
    };
    const bones = body.poseResolution.prepareBones().map(pose);

    assert.equal(prepareHumanColliderPlacementLowest([])(bones), Infinity);

    const lowest: number = prepareHumanColliderPlacementLowest(
      body.colliders.segments,
    )(bones);
    const [whole] = prepareHumanColliderMinima(body)(bones);
    assert.ok(nclose(lowest, whole!, 1e-12));
  });
});
