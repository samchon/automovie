import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStrikingRegion } from "../striking-body/prepareStrikingRegion";
import type { ILap } from "./ILap";
import { SIT_ON_LAP_THIGHS } from "./SIT_ON_LAP_THIGHS";

/**
 * Prepare the displayed lap's axes and bounds, read from one partner
 * observation.
 */
export function prepareLap(
  partner: IAutoMovieMotionHumanPerformerReader,
): (bones: IAutoMovieResolvedBones) => ILap {
  const { body } = partner;
  const left = prepareStrikingRegion(body, SIT_ON_LAP_THIGHS[0]);
  const right = prepareStrikingRegion(body, SIT_ON_LAP_THIGHS[1]);
  const turn = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return (bones: IAutoMovieResolvedBones): ILap => {
    const hips: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
      bones[AutoMovieCoreBoneIndex.leftUpperLeg]!.worldPosition,
      bones[AutoMovieCoreBoneIndex.rightUpperLeg]!.worldPosition,
    )(0.5);
    const knees: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
      bones[AutoMovieCoreBoneIndex.leftLowerLeg]!.worldPosition,
      bones[AutoMovieCoreBoneIndex.rightLowerLeg]!.worldPosition,
    )(0.5);
    const top: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
      left(bones).point,
      right(bones).point,
    )(0.5);
    const yaw: number =
      (Math.atan2(knees.x - hips.x, knees.z - hips.z) * 180) / Math.PI;
    return {
      bones,
      drop: hips.y - knees.y,
      frame: {
        position: top,
        rotation: turn(yaw),
      },
    };
  };
}
