import type { AutoMovieHumanSex } from "@automovie/interface";

import { HAND_DIGIT_JOINTS } from "../../hand-anthropometry/HAND_DIGIT_JOINTS";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";

/**
 * Circular contact radii in metres for one hand. The native digit walk
 * holds the proximal and distal joint measurements over their end shafts.
 * Interpolate the two tapes at the middle shaft of the circular proxy.
 * ESTIMATE: the girth of a digit goes with that of the hand.
 *
 * @param sex Survey table used for the hand.
 * @param handCircumference Girth of the hand over its knuckles, millimetres.
 */
export function humanCanonicalBodyDigitRadii(
  sex: AutoMovieHumanSex,
  handCircumference: number,
): Readonly<Record<string, number>> {
  const radii: Record<string, number> = {};
  const digits: (typeof HAND_DIGIT_JOINTS)[number] = HAND_DIGIT_JOINTS[sex === "female" ? 0 : 1];
  const scale: number = handCircumference / HUMAN_MEASURE_TABLE[sex].handCircumference[0]!;
  for (const [digit, name] of [
    [1, "Thumb"],
    [2, "Index"],
    [3, "Middle"],
    [4, "Ring"],
    [5, "Little"],
  ] as const) {
    const [last, next] = digits[digit - 1]!;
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
