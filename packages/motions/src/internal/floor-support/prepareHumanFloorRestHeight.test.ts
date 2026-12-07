import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanFloorRestHeight } from "./prepareHumanFloorRestHeight";

describe("prepareHumanFloorRestHeight", () => {
  const lying: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 3, z: 0 },
    yaw: 0,
    pitch: -90,
    roll: 0,
    joints: {},
    limbs: {},
  };

  test("ignores the posture's own root height", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const height = prepareHumanFloorRestHeight(body);
    assert.equal(height(lying), height({ ...lying, root: { x: 2, y: -5, z: 1 } }));
  });

  test("drops limb goals, so a planted reach does not move the rest height", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const height = prepareHumanFloorRestHeight(body);
    const reaching: IAutoMovieMotionHumanPosture = {
      ...lying,
      limbs: { leftHand: { point: { x: 0, y: -2, z: 0 } } },
    } as IAutoMovieMotionHumanPosture;
    assert.equal(height(reaching), height(lying));
  });

  test("rests a body lying on its back with hips lower than one standing upright", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const height = prepareHumanFloorRestHeight(body);
    const standing: IAutoMovieMotionHumanPosture = { ...lying, pitch: 0 };
    const back: number = height(lying);
    const upright: number = height(standing);
    // In the rig frame, standing feet already lie near y = 0 (upright root height ~ 0),
    // while pitching -90 deg about the rig origin drops the trunk below y = 0 so back > 0
    // and the supine hips sit well below standing hipHeight.
    assert.ok(back > 0 && back < body.measure.hipHeight / 2, `${back}`);
    assert.ok(Math.abs(upright) < 0.05, `${upright}`);
    assert.ok(back < upright + body.measure.hipHeight / 2);
  });
});
