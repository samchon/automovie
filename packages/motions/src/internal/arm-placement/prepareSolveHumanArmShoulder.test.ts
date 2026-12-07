import { AutoMovieEngineQuaternion, AutoMovieEngineRomTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { prepareSolveHumanArmShoulder } from "./prepareSolveHumanArmShoulder";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareSolveHumanArmShoulder", () => {
  test("returns identity at zero coordinates and pulls extreme coordinates back inside 180 deg minus ROM tolerance", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const setup = prepareHumanArmSetup(body, "right");
    const solve = prepareSolveHumanArmShoulder(setup);

    const origin = solve([0, 0, 0]);
    assert.ok(
      nclose(
        AutoMovieEngineQuaternion.angle(origin, AutoMovieEngineQuaternion.identity()),
        0,
        1e-9,
      ),
    );

    // Extreme swing coordinates are clamped short of the 180 deg antipode.
    const far = solve([1000, 0, 0]);
    const angleDeg: number =
      (AutoMovieEngineQuaternion.angle(far, AutoMovieEngineQuaternion.identity()) * 180) /
      Math.PI;
    assert.ok(angleDeg > 0 && angleDeg <= 180 - AutoMovieEngineRomTolerance + 1e-6);
  });
});
