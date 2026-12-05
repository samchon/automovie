import type { AutoMovieArchetypeQuadrupedEars } from "../../animals/AutoMovieArchetypeQuadrupedEars";

import { EQUINE_EAR_PROFILES_MULES } from "./EQUINE_EAR_PROFILES_MULES";
import { profileEquineEarProfiles } from "./profileEquineEarProfiles";

/** Same-sex Araucan ear/height mean ratios on the unchanged current mule body. */
export function muleEquineEarProfiles(
  sex: "male" | "female",
): AutoMovieArchetypeQuadrupedEars.IProfile {
  if (sex !== "male" && sex !== "female")
    throw new RangeError("Unknown mule ear-reference sex");
  let height: number = 0;
  let length: number = 0;
  let width: number = 0;
  for (const row of EQUINE_EAR_PROFILES_MULES)
    if (row.sex === sex) {
      height += row.withers;
      length += row.length;
      width += row.width;
    }
  return profileEquineEarProfiles(height, length, width);
}
