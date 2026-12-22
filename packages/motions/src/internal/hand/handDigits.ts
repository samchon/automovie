import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandShape,
} from "@automovie/interface";

import { emblemDigits } from "./emblemDigits";
import { posedDigit } from "./posedDigit";

/** The authored digits of a closed fist, the thumb across the fingers. */
const FIST: readonly IAutoMovieMotionHumanHand.ISequenceDigit[] = [
  posedDigit("thumb", [25, 45, 45]),
  posedDigit("index", [85, 95, 60]),
  posedDigit("middle", [85, 95, 60]),
  posedDigit("ring", [85, 95, 60]),
  posedDigit("little", [85, 95, 60]),
];

/** The authored digits of an open hand at ease. */
const EASED: readonly IAutoMovieMotionHumanHand.ISequenceDigit[] = [
  posedDigit("thumb", [5, 10, 10]),
  posedDigit("index", [5, 10, 5], 4),
  posedDigit("middle", [10, 12, 5]),
  posedDigit("ring", [12, 15, 8]),
  posedDigit("little", [15, 18, 8], -6),
];

/** The authored digits of one of two clasped hands, spread to lie between the other's and bent over its back. */
const CLASPED: readonly IAutoMovieMotionHumanHand.ISequenceDigit[] = [
  posedDigit("thumb", [20, 15, 10]),
  posedDigit("index", [60, 45, 20], 8),
  posedDigit("middle", [60, 45, 20], 8),
  posedDigit("ring", [60, 45, 20], 8),
  posedDigit("little", [60, 45, 20], 8),
];

/** What the digits of one hand do for a named shape or for authored digits. */
export function handDigits(
  side: AutoMovieHumanSide,
  fingers: handDigits.Fingers,
): readonly IAutoMovieMotionHumanHand.ISequenceDigit[] {
  if (typeof fingers !== "string") return fingers;
  if (fingers === "fist") return FIST;
  if (fingers === "eased") return EASED;
  if (fingers === "clasped") return CLASPED;
  return emblemDigits(side, fingers);
}

/** Companion types of {@link handDigits}. */
export namespace handDigits {
  /**
   * The digits of a gesturing hand: an emblem, a closed `fist`, an open hand at
   * ease (`eased`), one of two clasped hands (`clasped`), or authored digits.
   */
  export type Fingers =
    | IAutoMovieMotionHumanHandShape.Emblem
    | "fist"
    | "eased"
    | "clasped"
    | readonly IAutoMovieMotionHumanHand.ISequenceDigit[];
}
