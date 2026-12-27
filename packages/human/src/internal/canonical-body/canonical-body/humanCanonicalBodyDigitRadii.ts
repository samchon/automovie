import type {
  AutoMovieHumanSex,
  IAutoMovieHumanFingerGirths,
} from "@automovie/interface";

import { HAND_DIGIT_JOINTS } from "../../hand-anthropometry/HAND_DIGIT_JOINTS";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";

/**
 * Circular contact radii in metres for one hand. The native digit walk
 * holds the proximal and distal joint measurements over their end shafts.
 * Interpolate the two tapes at the middle shaft of the circular proxy.
 * ESTIMATE: the girth of a digit goes with that of the hand. A digit with a girth of
 * its own has it on the bone where a ring sits, and its other bones by the same share.
 *
 * @param sex Survey table used for the hand.
 * @param handCircumference Girth of the hand over its knuckles, millimetres.
 * @param girths The girths that were taken of single fingers of this hand.
 */
export function humanCanonicalBodyDigitRadii(
  sex: AutoMovieHumanSex,
  handCircumference: number,
  girths: IAutoMovieHumanFingerGirths = {},
): Readonly<Record<string, number>> {
  const radii: Record<string, number> = {};
  const digits: (typeof HAND_DIGIT_JOINTS)[number] = HAND_DIGIT_JOINTS[sex === "female"
    ? 0
    : 1];
  const usual: number = handCircumference /
    HUMAN_MEASURE_TABLE[sex].handCircumference[0]!;
  for (const [digit, name, field] of [
    [1, "Thumb", "thumbGirth"],
    [2, "Index", "indexFingerGirth"],
    [3, "Middle", "middleFingerGirth"],
    [4, "Ring", "ringFingerGirth"],
    [5, "Little", "littleFingerGirth"],
  ] as const) {
    const [last, next] = digits[digit - 1]!;
    // The thumb's second bone is its first free one.
    const ringed: number = digit === 1
      ? (next.girth + last.girth) / 2
      : next.girth;
    const own: number | undefined = girths[field];
    const scale: number = own === undefined ? usual : own / ringed;
    const near = scale * next.girth;
    const far = scale * last.girth;
    const radius = 1 / (2 * Math.PI * 1000);
    radii[name + (digit === 1 ? "Metacarpal" : "Proximal")] = near * radius;
    radii[name +
      (digit === 1 ? "Proximal" : "Intermediate")] =
      (near +
      far) / 2 * radius;
    radii[name + "Distal"] = far * radius;
  }
  return radii;
}
