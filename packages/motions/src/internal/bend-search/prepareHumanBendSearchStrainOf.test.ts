import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieQuaternion } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanBendSearchStrainOf } from "./prepareHumanBendSearchStrainOf";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanBendSearchStrainOf", () => {
  test("ranks extreme shoulder excursions strictly higher in strain than small excursions", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const factory = prepareHumanBendSearchStrainOf(body, "right");
    assert.ok(factory !== null);
    const strain = factory(undefined);
    const id: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    const hanging = body.hanging.right!;
    const neutral: IAutoMovieQuaternion = body.poseResolution.joint({
      bone: "rightUpperArm",
      ...hanging,
    });
    const mild: IAutoMovieQuaternion = body.poseResolution.joint({
      bone: "rightUpperArm",
      flexion: hanging.flexion + 10,
      abduction: hanging.abduction,
      twist: hanging.twist,
    });
    const extreme: IAutoMovieQuaternion = body.poseResolution.joint({
      bone: "rightUpperArm",
      flexion: 140,
      abduction: 110,
      twist: 60,
    });

    const restStrain: number = strain(neutral, id, id);
    const mildStrain: number = strain(mild, id, id);
    const extremeStrain: number = strain(extreme, id, id);
    assert.ok(restStrain >= 0);
    assert.ok(mildStrain > restStrain);
    assert.ok(extremeStrain > mildStrain);
  });
});
