import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { boneDependencies } from "./boneDependencies";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("boneDependencies", () => {
  test("lists every unique ancestor channel from tip bone to hips in order", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    assert.deepEqual(boneDependencies(body, "hips"), ["root"]);
    assert.deepEqual(boneDependencies(body, "head"), ["head", "trunk", "root"]);
    assert.deepEqual(boneDependencies(body, "rightHand"), [
      "rightHand",
      "rightArm",
      "trunk",
      "root",
    ]);
    assert.deepEqual(boneDependencies(body, "leftFoot"), ["leftLeg", "root"]);
  });
});
