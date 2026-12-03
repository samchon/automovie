import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieFitDigitToTarget,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import { prepareHumanArmOvershoot } from "../../posture/internal/prepareHumanArmOvershoot";
import { prepareReadHumanLimbSeed } from "../../posture/internal/prepareReadHumanLimbSeed";

/** Refine a bare hand's own-body point contact with its wrist free to turn. */
export function prepareFitHumanLimbKeyContact(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  fitted: IAutoMovieSeededChainFit,
  goal: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
) => IAutoMovieSeededChainFit {
  const limb = `${side}Arm` as const;
  const chain = body.chains[limb]!.chain;
  const bones = [chain.upper, chain.lower, chain.effector];
  const readSeed: ReturnType<typeof prepareReadHumanLimbSeed> =
    prepareReadHumanLimbSeed(body, limb);
  const elbow: number = AutoMovieEngineBoneIndex[chain.lower];
  const wrist: number = AutoMovieEngineBoneIndex[chain.effector];
  const room = prepareHumanArmOvershoot(body, side);
  return (fitted, goal, placed): IAutoMovieSeededChainFit => {
    if (goal.contact === undefined || goal.rotation === undefined) return fitted;
    const frame: IAutoMovieRigidTransform = {
      position: goal.point,
      rotation: goal.rotation,
    };
    const target: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(frame)(
      goal.contact,
    );
    const contact: ReturnType<typeof AutoMovieEngineKinematics.prepareFitDigitToTarget> =
      AutoMovieEngineKinematics.prepareFitDigitToTarget({
        skeleton: body.skeleton,
        topology: body.topology,
        rig: body.poseResolution,
        bones,
        effector: {
          bone: chain.effector,
          point: goal.contact,
          normal: { x: 0, y: -1, z: 0 },
        },
        jointAxes: AutoMovieEngineHumanoidJointAxes,
        restFrames: AutoMovieEngineHumanoidRestFrame,
      });
    // The hinged wrist fit can lose the contact if the preferred hand turn
    // has no reachable wrist. Prioritize the actual hand point over its turn.
    const closed: IAutoMovieFitDigitToTarget.IResult = contact(
      fitted.pose,
      target,
    );
    if (closed.residual > AutoMovieEngineFilmTolerance.REFINEMENT) return fitted;
    const joints = new Set(bones);
    const candidate: IAutoMoviePose = {
      ...fitted.pose,
      joints: [
        ...fitted.pose.joints.filter(({ bone }) => !joints.has(bone)),
        ...closed.joints,
      ],
    };
    const shown: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      candidate,
    );
    const obstacles: ReturnType<typeof HumanArmClearance.prepareObstacles> =
      HumanArmClearance.prepareObstacles(body, placed);
    const blockage: number = room(obstacles(shown), undefined, goal.bend)(
      shown[elbow]!.worldPosition,
      shown[wrist]!.worldPosition,
    );
    if (blockage > 0) return fitted;
    const seed: IAutoMovieSwivelSeed | null = readSeed(candidate);
    return seed === null ? fitted : { pose: candidate, seed };
  };
}
