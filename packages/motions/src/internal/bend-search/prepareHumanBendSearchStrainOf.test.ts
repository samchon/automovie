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
    const mild: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 1, y: 0, z: 0 },
      Math.PI / 18,
    );
    const extreme: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 0, z: 1 },
      (150 * Math.PI) / 180,
    );

    const restStrain: number = strain(id, id, id);
    const mildStrain: number = strain(mild, id, id);
    const extremeStrain: number = strain(extreme, id, id);
    assert.ok(restStrain >= 0);
    assert.ok(mildStrain >= 0);
    assert.ok(extremeStrain > restStrain);
    assert.ok(extremeStrain > mildStrain);
  });
});
