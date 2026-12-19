import type { IAutoMovieModelLaw } from "@automovie/interface";

import { HORSE_JENSEN_MEANS } from "../quadruped-anatomy/HORSE_JENSEN_MEANS";

/** The warmbloods' mean mass, with the girth's ratio squared and the height's. */
export const EQUINE_MASS: IAutoMovieModelLaw<"withers" | "girth"> = {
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
