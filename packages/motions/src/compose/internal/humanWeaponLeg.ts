import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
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
 * Parameter seconds: Film seconds.
 * Returns: The four axis ends, world metres.
 */
export function humanWeaponLeg(
  body: IAutoMovieMotionHumanBody,
  trajectory: HumanWeaponTrajectory,
  side: AutoMovieHumanSide,
  seconds: number,
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  kept?: (seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"]) => void,
  prepared?: IHumanPoseBones,
): IAutoMovieVector3[] {
  const bones: IAutoMovieResolvedBones =
    HumanWeaponBones(
      body,
      trajectory,
      seconds,
      HUMAN_WEAPON_ENDS[`${side}Leg`],
      LEG_CHANNELS[side],
      near,
      kept,
      prepared,
    );
  const foot: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
  return [
    bones[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition,
    bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
    foot.worldPosition,
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
      body.surfaces.sockets[side === "left" ? "ballLeft" : "ballRight"],
      foot,
    ).point,
  ];
}

/*
 * A striking leg depends on its base and trunk, while arms are fitted later and
 * cannot move it.
 */
const LEG_CHANNELS: Readonly<
  Record<AutoMovieHumanSide, readonly AutoMovieMotionHumanChannel[]>
> = {
  left: ["root", "trunk", "leftLeg"],
  right: ["root", "trunk", "rightLeg"],
};
