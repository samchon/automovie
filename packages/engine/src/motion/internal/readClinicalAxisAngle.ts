import type {
  AutoMovieClinicalAxis,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";

/*
 * The clinical reading of one rig angle, degrees, on the joint's rest frame;
 * an axis without a frame reads the rig angle itself.
 */
export function readClinicalAxisAngle(
  frame: IAutoMovieRestFrame | undefined,
  axis: AutoMovieClinicalAxis,
  angle: number,
): number {
  const axisFrame: IAutoMovieRestFrame[AutoMovieClinicalAxis] = frame?.[axis];
  if (axisFrame === undefined) return angle;
  return AutoMovieEngineKinematics.toClinicalAngle(angle, axisFrame)!;
}
