import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanWeaponBones } from "./HumanWeaponBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import type { HumanWeaponTrajectory } from "./HumanWeaponTrajectory";
import { HUMAN_WEAPON_ENDS } from "./HUMAN_WEAPON_ENDS";

/*
 * A striking leg at a film second, fitted on its action's free trajectory: the
 * hip, the knee, the ankle and the ball of the foot.
 * Parameter body: The performer's body.
 * Parameter trajectory: The action's free trajectory.
 * Parameter side: The leg's side.
 * Parameter prepared: The leg's endpoint reader, where its plan prepared one.
 * Returns: The four axis ends at a film second, world metres.
 */
export function prepareHumanWeaponLeg(
  body: IAutoMovieMotionHumanBody,
  trajectory: HumanWeaponTrajectory,
  side: AutoMovieHumanSide,
  prepared?: IHumanPoseBones,
): (
  t: number,
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  kept?: (
    seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
  ) => void,
) => IAutoMovieVector3[] {
  const left: boolean = side === "left";
  const ends: readonly AutoMovieHumanoidBone[] = left
    ? HUMAN_WEAPON_ENDS.leftLeg
    : HUMAN_WEAPON_ENDS.rightLeg;
  // A striking leg depends on its base and trunk, while arms are fitted later
  // and cannot move it.
  const channels: readonly AutoMovieMotionHumanChannel[] = left
    ? ["root", "trunk", "leftLeg"]
    : ["root", "trunk", "rightLeg"];
  const hip: number = left
    ? AutoMovieEngineBoneIndex.leftUpperLeg
    : AutoMovieEngineBoneIndex.rightUpperLeg;
  const knee: number = left
    ? AutoMovieEngineBoneIndex.leftLowerLeg
    : AutoMovieEngineBoneIndex.rightLowerLeg;
  const ankle: number = left
    ? AutoMovieEngineBoneIndex.leftFoot
    : AutoMovieEngineBoneIndex.rightFoot;
  const ball: (
    bone: IAutoMovieResolvedBone,
  ) => IAutoMovieHumanoidSurfaces.IPlaceResult =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      left
        ? body.surfaces.sockets.ballLeft
        : body.surfaces.sockets.ballRight,
    );
  return (
    t: number,
    near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
    kept?: (
      seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
    ) => void,
  ): IAutoMovieVector3[] => {
    const bones: IAutoMovieResolvedBones = HumanWeaponBones(
      body,
      trajectory,
      t,
      ends,
      channels,
      near,
      kept,
      prepared,
    );
    const foot: IAutoMovieResolvedBone = bones[ankle]!;
    return [
      bones[hip]!.worldPosition,
      bones[knee]!.worldPosition,
      foot.worldPosition,
      ball(foot).point,
    ];
  };
}
