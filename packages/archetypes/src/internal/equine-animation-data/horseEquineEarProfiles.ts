import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEars } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEars";
import { EQUINE_EAR_PROFILES_DONKEY } from "./EQUINE_EAR_PROFILES_DONKEY";
import { EQUINE_EAR_PROFILES_HORSE } from "./EQUINE_EAR_PROFILES_HORSE";
import { profileEquineEarProfiles } from "./profileEquineEarProfiles";

type Mean = "males" | "females" | "male" | "female" | "count";

/** The mean over both sexes, each weighted by its head count. */
const MEAN: IAutoMovieModelLaw<Mean> = {
  terms: [
    { factor: 1, powers: { males: 1, male: 1, count: -1 } },
    { factor: 1, powers: { females: 1, female: 1, count: -1 } },
  ],
};

/** The breadth carried over from the donkey: its width at the horse's length. */
const BREADTH: IAutoMovieModelLaw<"length" | "width" | "reference"> = {
  terms: [{ factor: 1, powers: { length: 1, width: 1, reference: -1 } }],
};

/**
 * The Campolina ear length over its own withers height, with a transferred
 * breadth.
 */
export function horseEquineEarProfiles(): AutoMovieArchetypeQuadrupedEars.IProfile {
  const horse = EQUINE_EAR_PROFILES_HORSE;
  const count: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { males: 1 } },
        { factor: 1, powers: { females: 1 } },
      ],
    },
    { males: horse.males, females: horse.females },
  );
  function mean(pair: readonly [number, number]): number {
    return AutoMovieCoreModelCompiler.derive(MEAN, {
      males: horse.males,
      females: horse.females,
      male: pair[0],
      female: pair[1],
      count,
    });
  }
  const length: number = mean(horse.length);
  return profileEquineEarProfiles(
    mean(horse.withers),
    length,
    AutoMovieCoreModelCompiler.derive(BREADTH, {
      length,
      width: EQUINE_EAR_PROFILES_DONKEY.width,
      reference: EQUINE_EAR_PROFILES_DONKEY.length,
    }),
    {
      x: 0.3,
      y: 1,
      z: 0.1,
    },
  );
}
