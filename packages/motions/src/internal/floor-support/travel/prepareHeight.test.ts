import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHeight } from "./prepareHeight";

describe("prepareHeight", () => {
  const posture = (y: number, joints: IAutoMovieMotionHumanPosture["joints"] = {}): IAutoMovieMotionHumanPosture => ({
    root: { x: 0.3, y, z: -1 },
    yaw: 25,
    pitch: 0,
    roll: 0,
    joints,
    limbs: {},
  });

  test("raises the root by exactly the depth of its lowest bone origin below the floor", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const height = prepareHeight(body);
    const lift: number = height(posture(0));
    assert.ok(lift > 0);
    // Raised by that height, the lowest origin rests on the floor.
    assert.ok(Math.abs(height(posture(lift))) < 1e-12);
  });

  test("moves one for one against the root height", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const height = prepareHeight(body);
    assert.ok(Math.abs(height(posture(0.2)) - (height(posture(0)) - 0.2)) < 1e-12);
  });

  test("lifts a squatting body less than a standing one", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const height = prepareHeight(body);
    const squat = posture(0, {
      leftUpperLeg: [100, 0, 0],
      rightUpperLeg: [100, 0, 0],
      leftLowerLeg: [120, 0, 0],
      rightLowerLeg: [120, 0, 0],
    });
    assert.ok(height(squat) < height(posture(0)));
  });
});
