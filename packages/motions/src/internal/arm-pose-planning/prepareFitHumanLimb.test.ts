import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareFitHumanLimb } from "./prepareFitHumanLimb";

/**
 * How near a fitted hand lies to its goal, metres: a millimetre, the goal
 * tolerance an arm's plan is solved to (`HUMAN_ARM_TRAJECTORY_TOLERANCE`).
 */
const REACH: number = 1e-3;

// Legacy test_motions_posture_limb_fit 2: on the average man standing with his
// arms down, the left hand's goal is its own place moved 0.15 m up and 0.2 m
// forward.
describe("prepareFitHumanLimb", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(standing).pose;
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  const rest: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
  const elbow: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition;
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: rest.x, y: rest.y + 0.15, z: rest.z + 0.2 },
    bend: { x: elbow.x + 0.1, y: elbow.y, z: elbow.z - 0.1 },
  };

  test("puts the hand on its goal within a millimetre and leaves a seed", () => {
    const fitted: IAutoMovieSeededChainFit = prepareFitHumanLimb(body, "leftArm")(pose, goal, [
      "left",
      "right",
    ]);
    const hand: IAutoMovieVector3 =
      body.poseResolution.resolveMap(fitted.pose)[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
    assert.ok(Math.hypot(hand.x - goal.point.x, hand.y - goal.point.y, hand.z - goal.point.z) <= REACH);
    assert.notEqual(prepareReadHumanLimbSeed(body, "leftArm")(fitted.pose), null);
  });
});
