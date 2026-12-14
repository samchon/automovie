import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import type { IWalkSwingPelvis } from "./IWalkSwingPelvis";
import { prepareWalkLegBehind } from "./prepareWalkLegBehind";

/**
 * Prepare the reading of a leg's thigh flexion, the bound a backward swing
 * keeps (see `prepareWalkReachSwing`).
 * Parameter body: The fixed body and leg lengths.
 * Parameter side: The leg.
 * Returns: The thigh's forward angle from the pelvis's vertical in the leg's
 * own plane, radians, the knee bent forward, for an ankle under a settled
 * pelvis.
 */
export function prepareWalkReachSwingPrepareFlexion(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (settled: IWalkSwingPelvis, ankle: IAutoMovieVector3) => number {
  const behind: (reach: number) => number =
    prepareWalkLegBehind(body);
  const hipOf: (settled: IWalkSwingPelvis) => IAutoMovieVector3 =
    side === "left" ? ({ hips }) => hips.left : ({ hips }) => hips.right;
  return (settled: IWalkSwingPelvis, ankle: IAutoMovieVector3): number => {
    const frame: IAutoMovieQuaternion =
      settled.pelvis ??
      humanPostureHeading({ yaw: settled.yaw, pitch: 0, roll: 0 });
    const v: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      ankle,
      hipOf(settled),
    );
    const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(frame),
      v,
    );
    return (
      Math.atan2(local.z, Math.hypot(local.x, local.y)) +
      behind(AutoMovieCoreVector3.length(v))
    );
  };
}
