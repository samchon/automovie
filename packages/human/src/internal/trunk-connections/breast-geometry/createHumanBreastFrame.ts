import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBreastFrame,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

import { humanTrunkFeatureFrameCreate } from "../../trunk/trunk-feature-frame/humanTrunkFeatureFrameCreate";
import type { IHumanBreastFrameParams } from "./IHumanBreastFrameParams";

/**
 * Construct the left breast's local orthonormal feature frame at `input.apex`
 * by rotating the chest wall's horizontal outward normal `(tz, 0, -tx)` downward
 * by `params.downwardTiltRad`.
 *
 * Mathematical basis (`Derived` rigid pitch from `ESTIMATE` tilt angle):
 * - Given horizontal wall tangent `t = (tx, tz)`, the outward section normal
 *   is `n = (tz, 0, -tx)`.
 * - Pitching `n` downward toward `-Y` by `theta = params.downwardTiltRad`
 *   yields unit axis `(n_x cos(theta), -sin(theta), n_z cos(theta))`, from
 *   which `humanTrunkFeatureFrameCreate` constructs the right-handed frame.
 */
export function createHumanBreastFrame(
  input: IAutoMovieHumanBreastFrame.IInput,
  params: IHumanBreastFrameParams,
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  if (Math.abs(params.downwardTiltRad) >= Math.PI / 2)
    throw new Error(
      "breast frame downwardTiltRad must lie strictly within (-pi/2, pi/2)",
    );
  const tangentNorm: number = Math.hypot(input.tangent[0], input.tangent[1]);
  if (tangentNorm === 0)
    throw new Error("breast frame wall tangent must be non-zero");

  const nx: number = input.tangent[1] / tangentNorm;
  const nz: number = -input.tangent[0] / tangentNorm;
  const cosTilt: number = Math.cos(params.downwardTiltRad);
  const sinTilt: number = Math.sin(params.downwardTiltRad);
  const axis: AutoMovieVector3Tuple = [
    nx * cosTilt,
    -sinTilt,
    nz * cosTilt,
  ];
  return humanTrunkFeatureFrameCreate(input.apex, axis);
}
