import type {
  IAutoMovieHumanFootBones,
  IAutoMovieHumanFootConstruction,
} from "@automovie/interface";

import { humanFootBonesOf } from "../foot-bones/humanFootBonesOf";

/**
 * Both sides' anatomical centres, in the frame the chains are built in.
 *
 * @param inputs Dimensions in calibration millimetres.
 */
export function humanFootConstructionBones(
  inputs: IAutoMovieHumanFootConstruction.IInputs,
): Record<"left" | "right", IAutoMovieHumanFootBones.IBones> {
  return {
    left: humanFootBonesOf(inputs.left, 1).bones,
    right: humanFootBonesOf(inputs.right, -1).bones,
  };
}
