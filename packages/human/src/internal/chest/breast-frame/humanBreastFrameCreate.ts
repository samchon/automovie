import type {
  IAutoMovieHumanBreastFrame,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

import { humanTrunkFeatureFrameCreate } from "../../trunk/trunk-feature-frame/humanTrunkFeatureFrameCreate";
import { HUMAN_BREAST_FRAME_TILT } from "./HUMAN_BREAST_FRAME_TILT";

/**
 * Construct the left breast's feature frame at its apex. The chest wall's
 * horizontal outward normal is pitched downward by the conventional tilt.
 */
export function humanBreastFrameCreate(
  input: IAutoMovieHumanBreastFrame.IInput,
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  const norm: number = Math.hypot(input.tangent[0], input.tangent[1]);
  if (norm === 0)
    throw new Error("breast frame wall tangent must be non-zero");
  const nx: number = input.tangent[1] / norm;
  const nz: number = -input.tangent[0] / norm;
  const cos: number = Math.cos(HUMAN_BREAST_FRAME_TILT);
  return humanTrunkFeatureFrameCreate(input.apex, [
    nx * cos,
    -Math.sin(HUMAN_BREAST_FRAME_TILT),
    nz * cos,
  ]);
}
