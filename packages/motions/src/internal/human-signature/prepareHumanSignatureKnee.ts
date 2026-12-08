import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSignature,
} from "@automovie/interface";

import { prepareHumanSignatureFlexion } from "./prepareHumanSignatureFlexion";

/** A knee's flexion, degrees. */
export function prepareHumanSignatureKnee(
  reader: IAutoMovieMotionHumanSignature.IBones,
  side: AutoMovieHumanSide,
): (t: number) => number {
  return side === "left"
    ? prepareHumanSignatureFlexion(
        reader,
        "leftUpperLeg",
        "leftLowerLeg",
        "leftFoot",
      )
    : prepareHumanSignatureFlexion(
        reader,
        "rightUpperLeg",
        "rightLowerLeg",
        "rightFoot",
      );
}
