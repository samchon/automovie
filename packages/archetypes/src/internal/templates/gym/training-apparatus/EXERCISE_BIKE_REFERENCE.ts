import type { AutoMovieArchetypeExerciseBike } from "../../../../templates/gym/AutoMovieArchetypeExerciseBike";

/**
 * The floor base, metres, and the mass, kilograms, of a bike whose author states
 * none.
 *
 * @reference [Peloton Bike user manual, specifications](https://manualshive.com/en/manual/peloton/pl-01/1523449?page=7):
 *   135 lb (61 kg), a footprint of 4 x 2 ft (120 x 60 cm).
 */
export const EXERCISE_BIKE_REFERENCE = {
  length: 1.2,
  width: 0.6,
  mass: 61,
} as const satisfies Partial<Record<AutoMovieArchetypeExerciseBike.Dimension, number>>;
