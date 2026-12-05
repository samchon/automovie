import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

import { EQUINE_ICELANDIC_PROFILE_TABLE } from "./EQUINE_ICELANDIC_PROFILE_TABLE";

/*
 * The measured Icelandic cohort and the extra gaits a film author may select.
 */
/**
 * Give the existing horse geometry the Icelandic height band, cohort figures
 * and gaits (`TABLE`).
 * Parameter base: The ordinary producer's shared rig, material and tack profile.
 * Returns: A horse profile with the same producer id, scaled cohort
 * dimensions and distinct visible names.
 */
export function shapeEquineIcelandicProfile(
  base: AutoMovieArchetypeEquine.IProfile,
): AutoMovieArchetypeEquine.IProfile {
  return {
    ...base,
    names: {
      saddle: "Icelandic saddle horse",
      harness: "Icelandic driving horse",
      both: "Icelandic postilion horse",
      pack: "Icelandic pack horse",
      bare: "untacked Icelandic horse",
    },
    bands: {
      ...base.bands,
      withersHeight: AutoMovieArchetypeBand.metres(1.3, 1.43, JENSEN),
    },
    girth: (height: number): number => (height * 1.66) / 1.38,
    mass: 366,
    table: EQUINE_ICELANDIC_PROFILE_TABLE,
  };
}

/**
 * Measured mature Icelandic horses, Jensen et al. 2019 Table 2.
 */
const JENSEN: string =
  "Jensen et al. 2019, Acta Vet Scand 61:63 Table 2, 43 adult Icelandic horses (https://doi.org/10.1186/s13028-019-0498-5)";
