import type { AutoMovieHumanSex } from "@automovie/interface";

import { humanDigitJointsAt } from "../../digit/digit-joints/humanDigitJointsAt";

/**
 * Circular contact radii in metres for one hand. The native digit walk
 * holds the proximal and distal joint measurements over their end shafts.
 * Interpolate the two tapes at the middle shaft of the circular proxy.
 *
 * @param sex Survey table used for the hand.
 * @param handLength Stylion to middle fingertip, millimetres.
 */
export function humanCanonicalBodyDigitRadii(
  sex: AutoMovieHumanSex,
  handLength: number,
): Readonly<Record<string, number>> {
  const radii: Record<string, number> = {};
  for (const [digit, name] of [
    [1, "Thumb"],
    [2, "Index"],
    [3, "Middle"],
    [4, "Ring"],
    [5, "Little"],
  ] as const) {
    const near = humanDigitJointsAt(sex, handLength, digit, 2).girth;
    const far = humanDigitJointsAt(sex, handLength, digit, 1).girth;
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
