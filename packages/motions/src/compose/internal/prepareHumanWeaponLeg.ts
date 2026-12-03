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
} from "@automovie/interface";

import { prepareHumanWeaponBones } from "./prepareHumanWeaponBones";
import type { IHumanWeaponBonesRead } from "./IHumanWeaponBonesRead";
import type { IHumanWeaponTableRead } from "./IHumanWeaponTableRead";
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
 * Returns: The four axis ends, world metres, and the seeds their fits were
 * chosen at, at a film second.
 */
export function prepareHumanWeaponLeg(
  body: IAutoMovieMotionHumanBody,
  trajectory: HumanWeaponTrajectory,
  side: AutoMovieHumanSide,
  prepared?: IHumanPoseBones,
): IHumanWeaponTableRead {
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
  const bones: ReturnType<typeof prepareHumanWeaponBones> =
    prepareHumanWeaponBones(body, trajectory, ends, channels, prepared);
  return (
    t: number,
    near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  ): ReturnType<IHumanWeaponTableRead> => {
    const read: IHumanWeaponBonesRead = bones(t, near);
    const foot: IAutoMovieResolvedBone = read.bones[ankle]!;
    return {
      ends: [
        read.bones[hip]!.worldPosition,
        read.bones[knee]!.worldPosition,
        foot.worldPosition,
        ball(foot).point,
      ],
      seeds: read.seeds,
    };
  };
}
