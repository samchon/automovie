import type { AutoMovieArchetypeQuadrupedEars } from "../../../animals/AutoMovieArchetypeQuadrupedEars";

import { MULES } from "./MULES";
import { profile } from "./profile";

/** Same-sex Araucan ear/height mean ratios on the unchanged current mule body. */
export function mule(
  sex: "male" | "female",
): AutoMovieArchetypeQuadrupedEars.IProfile {
  if (sex !== "male" && sex !== "female")
    throw new RangeError("Unknown mule ear-reference sex");
  let height: number = 0;
  let length: number = 0;
  let width: number = 0;
  for (const row of MULES)
    if (row.sex === sex) {
      height += row.withers;
      length += row.length;
      width += row.width;
    }
  return profile(height, length, width);
}
