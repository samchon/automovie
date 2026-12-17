import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { prepareHeight } from "./prepareHeight";

describe("prepareHeight", () => {
  function reader(body: IAutoMovieMotionHumanBody) {
    const resolve = prepareResolveHumanPosture(body);
    const bones = preparePoseBones(body);
    const at = prepareHeight(body);
    return (value: IAutoMovieMotionHumanPosture): number => at(bones(resolve(value).pose));
  }
  const posture = (y: number, joints: IAutoMovieMotionHumanPosture["joints"] = {}): IAutoMovieMotionHumanPosture => ({
    root: { x: 0.3, y, z: -1 },
    yaw: 25,
    pitch: 0,
    roll: 0,
    joints,
    limbs: {},
  });

  test("raises the root by exactly the depth of its lowest surface below the floor", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const height = reader(body);
    const lift: number = height(posture(-0.5));
    assert.ok(lift > 0);
    // Raised by that height, the lowest surface rests on the floor.
    assert.ok(Math.abs(height(posture(-0.5 + lift))) < 1e-12);
  });

  test("moves one for one against the root height", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const height = reader(body);
    assert.ok(Math.abs(height(posture(0.2)) - (height(posture(0)) - 0.2)) < 1e-12);
  });

  test("lifts a squatting body less than a standing one", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const height = reader(body);
    const squat = posture(0, {
      leftUpperLeg: [100, 0, 0],
      rightUpperLeg: [100, 0, 0],
      leftLowerLeg: [120, 0, 0],
      rightLowerLeg: [120, 0, 0],
    });
    assert.ok(height(squat) < height(posture(0)));
  });
});
