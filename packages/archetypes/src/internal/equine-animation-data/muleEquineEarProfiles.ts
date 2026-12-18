import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeQuadrupedEars } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEars";
import { EQUINE_EAR_PROFILES_MULES } from "./EQUINE_EAR_PROFILES_MULES";
import { profileEquineEarProfiles } from "./profileEquineEarProfiles";

/** Same-sex Araucan ear/height mean ratios on the unchanged current mule body. */
export function muleEquineEarProfiles(
  sex: "male" | "female",
): AutoMovieArchetypeQuadrupedEars.IProfile {
  const rows = EQUINE_EAR_PROFILES_MULES.filter((row) => row.sex === sex);
  // The sheet's ratios are of the sex's means, which are the ratios of its
  // sums, one term of the law to a row.
  const sum = (measure: "withers" | "length" | "width"): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: rows.map((row) => ({ factor: row[measure] })) },
      {},
    );
  return profileEquineEarProfiles(sum("withers"), sum("length"), sum("width"));
}
