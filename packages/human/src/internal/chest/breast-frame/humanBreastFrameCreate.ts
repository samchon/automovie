import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBreastFrame,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

import { humanTrunkFeatureFrameCreate } from "../../trunk/trunk-feature-frame/humanTrunkFeatureFrameCreate";
import { HUMAN_BREAST_FRAME_TILT } from "./HUMAN_BREAST_FRAME_TILT";

/**
 * The frame of the left breast.
 *
 * @param input The bust point and the wall's tangent there.
 * @returns The frame; the right breast's is its reflection.
 */
export function humanBreastFrameCreate(
  input: IAutoMovieHumanBreastFrame.IInput,
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  // The wall's outward normal in the section plane is the tangent turned a
  // quarter back: (tz, -tx) points forward and outward on the front.
  const nx: number = input.tangent[1];
  const nz: number = -input.tangent[0];
  const axis: AutoMovieVector3Tuple = [
    nx * Math.cos(HUMAN_BREAST_FRAME_TILT),
    -Math.sin(HUMAN_BREAST_FRAME_TILT),
    nz * Math.cos(HUMAN_BREAST_FRAME_TILT),
  ];

  return humanTrunkFeatureFrameCreate(input.apex, axis);
}
