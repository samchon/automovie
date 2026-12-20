import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { EXERCISE_BIKE_PELOTON_SOURCE } from "./EXERCISE_BIKE_PELOTON_SOURCE";

/** The band of each exercise bike dimension. */
export const EXERCISE_BIKE_BANDS: Readonly<Partial<Record<AutoMovieArchetypeExerciseBike.Dimension, IAutoMovieModelBand>>> = {
  mass: AutoMovieArchetypeBand.of("kg", 61, 61, EXERCISE_BIKE_PELOTON_SOURCE),
};
