import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareWalkLegBehind } from "./prepareWalkLegBehind";
import type { IWalkSwingPelvis } from "./IWalkSwingPelvis";

/*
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
    side === "left"
      ? ({ hips }) => hips.left
      : ({ hips }) => hips.right;
  return (settled: IWalkSwingPelvis, ankle: IAutoMovieVector3): number => {
    const frame: IAutoMovieQuaternion =
      settled.pelvis ??
      humanPostureHeading({ yaw: settled.yaw, pitch: 0, roll: 0 });
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      ankle,
      hipOf(settled),
    );
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame),
      v,
    );
    return (
      Math.atan2(local.z, Math.hypot(local.x, local.y)) +
      behind(AutoMovieEngineVector3.length(v))
    );
  };
}
