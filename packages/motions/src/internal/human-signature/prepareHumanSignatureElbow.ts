import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSignature,
} from "@automovie/interface";

import { prepareHumanSignatureFlexion } from "./prepareHumanSignatureFlexion";

/** An elbow's flexion, degrees. */
export function prepareHumanSignatureElbow(
  reader: IAutoMovieMotionHumanSignature.IBones,
  side: AutoMovieHumanSide,
): (t: number) => number {
  return side === "left"
    ? prepareHumanSignatureFlexion(
        reader,
        "leftUpperArm",
        "leftLowerArm",
        "leftHand",
      )
    : prepareHumanSignatureFlexion(
        reader,
        "rightUpperArm",
        "rightLowerArm",
        "rightHand",
      );
}
