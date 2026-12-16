import type {
  IAutoMovieHumanGlutealFrame,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

import { humanTrunkFeatureFrameCreate } from "../trunk-feature-frame/humanTrunkFeatureFrameCreate";
import { HUMAN_GLUTEAL_FRAME_TILT } from "./HUMAN_GLUTEAL_FRAME_TILT";

/**
 * The frame of the left buttock.
 *
 * @param input The buttock point and the wall's tangent there.
 * @returns The frame; the right buttock's is its reflection.
 */
export function humanGlutealFrameCreate(
  input: IAutoMovieHumanGlutealFrame.IInput,
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  // Turn a unit tangent before pitching the frame. A derivative in
  // mm/radian changes speed with the wall size and chart parameter.
  const speed: number = Math.hypot(...input.tangent);
  if (!(speed > 0 && Number.isFinite(speed)))
    throw new RangeError("The gluteal frame requires a finite nonzero wall tangent.");
  const nx: number = input.tangent[1] / speed;
  const nz: number = -input.tangent[0] / speed;

  return humanTrunkFeatureFrameCreate(input.apex, [
    nx * Math.cos(HUMAN_GLUTEAL_FRAME_TILT),
    -Math.sin(HUMAN_GLUTEAL_FRAME_TILT),
    nz * Math.cos(HUMAN_GLUTEAL_FRAME_TILT),
  ]);
}
