import type {
  IAutoMovieHumanBreastFrame,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

import type { IHumanBreastFrameParams } from "../../trunk-connections/breast-geometry/IHumanBreastFrameParams";
import { createHumanBreastFrame } from "../../trunk-connections/breast-geometry/createHumanBreastFrame";
import { HUMAN_BREAST_FRAME_TILT } from "./HUMAN_BREAST_FRAME_TILT";

/**
 * Construct the left breast's feature frame using injected pitch parameters
 * (defaulting to the conventional downward tilt).
 */
export function humanBreastFrameCreate(
  input: IAutoMovieHumanBreastFrame.IInput,
  params: IHumanBreastFrameParams = {
    downwardTiltRad: HUMAN_BREAST_FRAME_TILT,
  },
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  return createHumanBreastFrame(input, params);
}
