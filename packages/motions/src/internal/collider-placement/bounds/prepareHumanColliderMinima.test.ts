import type { IAutoMovieMotionHumanBody, IAutoMoviePose } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareHumanColliderMinima } from "./prepareHumanColliderMinima";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanColliderMinima", () => {
  test("computes ordered group floor minima whose overall minimum matches the whole-body minimum", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const pose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: null,
      joints: [],
    };
    const bones = body.poseResolution.prepareBones().map(pose);

    const [whole] = prepareHumanColliderMinima(body)(bones);
    const [feet, head, empty] = prepareHumanColliderMinima(body, [
      ["leftFoot", "rightFoot", "leftToes", "rightToes"],
      ["head"],
      [],
    ])(bones);

    assert.ok(whole !== undefined && feet !== undefined && head !== undefined);
    // Standing rest pose: feet sit below the head and determine the lowest body point.
    assert.ok(feet < head - 1.0);
    assert.ok(nclose(whole, feet, 1e-6));
    assert.equal(empty, Infinity);
  });
});
