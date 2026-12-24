import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";

/**
 * The maker's bike read.
 */
const EXERCISE_BIKE_PELOTON_SOURCE: string = "Peloton Bike user manual, specifications: 135 lb (61 kg), a 4 x 2 ft (120 x 60 cm) footprint (https://manualshive.com/en/manual/peloton/pl-01/1523449?page=7)";

/** The band of each exercise bike dimension. */
export const EXERCISE_BIKE_BANDS: Readonly<Partial<Record<AutoMovieArchetypeExerciseBike.Dimension, IAutoMovieModelBand>>> = {
  mass: AutoMovieArchetypeBand.of("kg", 61, 61, EXERCISE_BIKE_PELOTON_SOURCE),
};
