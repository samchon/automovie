import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import type { ISettling as IEaseHumanArmsSettling } from "./ISettling";

/*
 * An action's arms handed between two sets of joints by an IK weight (ozz-
 * animation `IKTwoBoneJob::weight`, which lerps the IK correction toward
 * identity, `src/animation/runtime/ik_two_bone_job.cc`; Godot's modifier
 * `influence`, `scene/3d/skeleton_3d.cpp`): a hand entered off where the
 * action's trajectory lays it settles onto the trajectory over the action's first
 * stretch, and an arm leaving a trajectory is eased onto the arm that follows,
 * instead of snapping between the two in a cut.
 */

/**
 * The hands an action is entered with off where its trajectory lays them at
 * its start: each wrist farther than the skin the tangle audit allows
 * (`AutoMovieEngineFilmTolerance.SELF`) from the trajectory's, with that
 * side's arm and digit joints as entered, to settle from.
 * Parameter body: The body.
 * Returns: For the action's posture at its start, its arms written, and the
 * pose the action is entered with, as displayed, the settling sides and
 * their entered joints.
 */
export function prepareSettling(
  body: IAutoMovieMotionHumanBody,
): (laid: IAutoMovieMotionHumanPosture, shown: IAutoMoviePose) => IEaseHumanArmsSettling {
  const hands: readonly AutoMovieHumanoidBone[] = ["leftHand", "rightHand"];
  // Each hand with its wrist's index and its three arm bones, once.
  const arms: {
    side: AutoMovieHumanSide;
    handAt: number;
    upper: `${AutoMovieHumanSide}UpperArm`;
    lower: `${AutoMovieHumanSide}LowerArm`;
    hand: `${AutoMovieHumanSide}Hand`;
  }[] = [
    {
      side: "left",
      handAt: AutoMovieEngineBoneIndex.leftHand,
      upper: "leftUpperArm",
      lower: "leftLowerArm",
      hand: "leftHand",
    },
    {
      side: "right",
      handAt: AutoMovieEngineBoneIndex.rightHand,
      upper: "rightUpperArm",
      lower: "rightLowerArm",
      hand: "rightHand",
    },
  ];
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    hands,
  );
  const angles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanArmAnglesAngles>
  > = {
    left: prepareHumanArmAnglesAngles("left"),
    right: prepareHumanArmAnglesAngles("right"),
  };
  return (
    laid: IAutoMovieMotionHumanPosture,
    shown: IAutoMoviePose,
  ): IEaseHumanArmsSettling => {
    const trajectory: IAutoMovieResolvedBones = posed(resolve(laid).pose);
    const entry: IAutoMovieResolvedBones = posed(shown);
    const sides: Partial<Record<AutoMovieHumanSide, true>> = {};
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { side, handAt, upper, lower, hand } of arms) {
      if (
        AutoMovieEngineVector3.distance(
          trajectory[handAt]!.worldPosition,
          entry[handAt]!.worldPosition,
        ) <= AutoMovieEngineFilmTolerance.SELF
      )
        continue;
      sides[side] = true;
      const arm: IAutoMovieMotionHumanArmAngles.IAngles =
        angles[side](shown);
      joints[upper] = arm.upper;
      joints[lower] = arm.lower;
      joints[hand] = arm.hand;
      for (const [bone, angles] of Object.entries(arm.fingers ?? {}))
        if (angles !== undefined)
          joints[bone as AutoMovieHumanoidBone] = angles;
    }
    return { sides, joints };
  };
}
