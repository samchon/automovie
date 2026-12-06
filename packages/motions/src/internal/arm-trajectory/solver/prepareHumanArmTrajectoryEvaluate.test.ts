import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IHumanArmTrajectoryContextProblem } from "../kinematics/IHumanArmTrajectoryContextProblem";
import { prepareHumanArmTrajectoryContext } from "../prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";

/** The resting shoulder's abduction, degrees: the upper arm held off the trunk. */
const ABDUCTION: number = 15;

/**
 * The box's half size, metres: smaller than a fingertip's spacing from the
 * next finger, so only the index distal reaches it.
 */
const HALF: number = 0.004;

/**
 * How far the fingertip sits inside the box, metres: past the planner's
 * millimetre, within a pad's yield (`PAD`).
 */
const SUNK: number = 0.002;

/** The depth the index pad is declared pressed to, metres: a pad's 1.83 mm yield. */
const PAD: number = 0.00183;

/**
 * The worst excess of the average man's hanging right arm, read still at rest,
 * with a small rigid box 2 mm over the tip of his right index distal phalanx,
 * along the phalanx and nowhere near any other part of the arm.
 */
async function prepareReadPressed(): Promise<(pressed?: readonly AutoMovieHumanoidBone[]) => number> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { rightUpperArm: [0, ABDUCTION, 0] },
    limbs: {},
  }).pose;
  const rest: IAutoMovieMotionHumanArmAngles.IAngles = prepareHumanArmAnglesAngles("right")(pose);

  // The index distal capsule's tip sphere, in the world.
  const bone: IAutoMovieResolvedBone =
    body.poseResolution.resolveMap(pose)[AutoMovieEngineBoneIndex.rightIndexDistal]!;
  const capsule: Extract<IAutoMoviePhysicalShape, { kind: "capsule" }> = body.profile.segments
    .find((s: IAutoMoviePhysicalSegment): boolean => s.bone === "rightIndexDistal")!
    .shapes.find(
      (s: IAutoMoviePhysicalShape): s is Extract<IAutoMoviePhysicalShape, { kind: "capsule" }> =>
        s.kind === "capsule",
    )!;
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    bone.worldRotation,
    capsule.transform.rotation,
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(turn, { x: 0, y: 1, z: 0 });
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, capsule.transform.position),
    ),
    AutoMovieEngineVector3.scale(axis, capsule.halfLength),
  );
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    material: "wood",
    kind: "box",
    halfExtents: { x: HALF, y: HALF, z: HALF },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieEngineQuaternion.identity() },
  };
  return (pressed?: readonly AutoMovieHumanoidBone[]): number => {
    const external: IAutoMovieMotionHumanColliders.IExternal = {
      subject: "support",
      part: "top",
      pose: {
        position: AutoMovieEngineVector3.add(
          tip,
          AutoMovieEngineVector3.scale(axis, capsule.radius - SUNK + HALF),
        ),
        rotation: turn,
      },
      shapes: [box],
      rigid: true,
      ...(pressed === undefined ? {} : { pressed: { bones: pressed, depth: PAD } }),
    };
    const base: IHumanArmTrajectoryContextProblem["bases"][number] = {
      pose,
      others: [],
      externals: [external],
    };
    const context: IHumanArmTrajectoryModelContext = prepareHumanArmTrajectoryContext(body, ["right"])({
      body,
      times: [0, 0.5, 1],
      bases: [base, base, base],
      ratio: (): number => 0,
      arms: [{ side: "right", rest, sites: [undefined, undefined, undefined] }],
      still: true,
    });
    const at: number[] = [...context.rest[0]!];
    return prepareHumanArmTrajectoryEvaluate(context)([[at, at, at]]).worst.value;
  };
}

describe("prepareHumanArmTrajectoryEvaluate", () => {
  for (const [title, pressed, admitted] of [
    ["refuses a fingertip 2 mm inside a rigid support it is not pressed on", undefined, false],
    ["admits the index distal declared pressed on the support to its pad's depth", ["rightIndexDistal"], true],
    ["keeps the support's surface for the index distal where only the thumb is pressed", ["rightThumbDistal"], false],
  ] as const)
    test(title, async () => {
      const read = await prepareReadPressed();
      assert.equal(read(pressed) <= HUMAN_ARM_TRAJECTORY_TOLERANCE, admitted);
    });
});
