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
  // The tangent turned a quarter back points backward and outward on the back wall.
  const nx: number = input.tangent[1];
  const nz: number = -input.tangent[0];

  return humanTrunkFeatureFrameCreate(input.apex, [
    nx * Math.cos(HUMAN_GLUTEAL_FRAME_TILT),
    -Math.sin(HUMAN_GLUTEAL_FRAME_TILT),
    nz * Math.cos(HUMAN_GLUTEAL_FRAME_TILT),
  ]);
}
