import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

import { HORSE_JENSEN_MEANS } from "../quadruped-anatomy/HORSE_JENSEN_MEANS";

/** The warmbloods' mean mass, with the girth's ratio squared and the height's. */
const MASS: IAutoMovieModelLaw<"withers" | "girth"> = {
  terms: [
    {
      factor: HORSE_JENSEN_MEANS.mass,
      powers: {
        girth: { power: 2, per: HORSE_JENSEN_MEANS.girth },
        withers: { power: 1, per: HORSE_JENSEN_MEANS.withers },
      },
    },
  ],
};

/**
 * An equid's mass from its height at the withers and its heart girth, where no
 * mass was read with its size: the warmbloods' mean mass scaled by the girth's
 * ratio squared times the height's.
 */
export function massEquineArchetype(withers: number, girth: number): number {
  return AutoMovieCoreModelCompiler.derive(MASS, { withers, girth });
}
