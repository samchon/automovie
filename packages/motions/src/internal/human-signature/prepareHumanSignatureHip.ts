import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSignature,
} from "@automovie/interface";

import { prepareHumanSignatureFlexion } from "./prepareHumanSignatureFlexion";

/** A hip's flexion: the thigh's turn from the trunk's line, degrees. */
export function prepareHumanSignatureHip(
  reader: IAutoMovieMotionHumanSignature.IBones,
  side: AutoMovieHumanSide,
): (t: number) => number {
  // The trunk's line continued through the hip: straight is no flexion.
  return side === "left"
    ? prepareHumanSignatureFlexion(
        reader,
        "neck",
        "leftUpperLeg",
        "leftLowerLeg",
      )
    : prepareHumanSignatureFlexion(
        reader,
        "neck",
        "rightUpperLeg",
        "rightLowerLeg",
      );
}
