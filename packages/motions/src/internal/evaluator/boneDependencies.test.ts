import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { boneDependencies } from "./boneDependencies";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("boneDependencies", () => {
  test("lists every unique ancestor channel from tip bone to hips in order", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    assert.deepEqual(boneDependencies(body, "hips"), ["trunk"]);
    assert.deepEqual(boneDependencies(body, "head"), ["head", "trunk"]);
    assert.deepEqual(boneDependencies(body, "rightHand"), [
      "rightArm",
      "trunk",
    ]);
    assert.deepEqual(boneDependencies(body, "rightIndexDistal"), [
      "rightHand",
      "rightArm",
      "trunk",
    ]);
    assert.deepEqual(boneDependencies(body, "leftFoot"), ["leftLeg", "trunk"]);
  });
});
