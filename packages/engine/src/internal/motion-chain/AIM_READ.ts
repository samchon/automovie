import type { IAutoMovieMotionChain } from "@automovie/interface";

import { FILM_REFINEMENT_ANGLE } from "../film-tolerance/FILM_REFINEMENT_ANGLE";

export const AIM_READ: IAutoMovieMotionChain.ISolver = {
  iterations: 1,
  tolerance: FILM_REFINEMENT_ANGLE,
};
