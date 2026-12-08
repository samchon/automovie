import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineSwingTwistRange,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { prepareReadHumanArmJointRotation } from "../arm-trajectory/kinematics/prepareReadHumanArmJointRotation";
import { prepareSolveHumanArmShoulder } from "./prepareSolveHumanArmShoulder";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareSolveHumanArmShoulder", () => {
  /**
   * The planning chart is centred on the shoulder's forward direction, the
   * upper arm at 90 degrees of flexion (`prepareHumanArmChart`), so zero
   * coordinates point the upper arm there. A place far beyond the range is
   * drawn back short of the swing from rest's antipode.
   */
  test("points the arm forward at zero coordinates and pulls extreme coordinates back inside 180 deg minus ROM tolerance", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const setup = prepareHumanArmSetup(body, "right");
    const solve = prepareSolveHumanArmShoulder(setup);
    const read = AutoMovieEngineSwingTwistRange.prepareRead(setup.joint);

    const forward = read(
      prepareReadHumanArmJointRotation(setup, setup.bones.upper)([90, 0, 0]),
    ).direction;
    const origin = read(solve([0, 0, 0])).direction;
    assert.ok(
      nclose(
        Math.acos(Math.min(1, AutoMovieEngineVector3.dot(origin, forward))),
        0,
        1e-6,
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
