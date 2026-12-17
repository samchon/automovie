import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";

/**
 * Give the horse the Icelandic height band, names and cohort figures.
 *
 * @param base The horse's profile.
 * @returns The Icelandic horse's profile, under the horse's producer id.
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
      withersHeight: AutoMovieArchetypeBand.metres(
        1.3,
        1.43,
        "Jensen et al. 2019, Acta Vet Scand 61:63 Table 2, 43 adult Icelandic horses (https://doi.org/10.1186/s13028-019-0498-5)",
      ),
    },
    girth: (height: number): number => (height * 1.66) / 1.38,
    mass: 366,
  };
}
