import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeExerciseBike } from "../../gym/AutoMovieArchetypeExerciseBike";
import { EXERCISE_BIKE_PELOTON_SOURCE } from "./EXERCISE_BIKE_PELOTON_SOURCE";
import { EXERCISE_BIKE_UNREAD_SOURCE } from "./EXERCISE_BIKE_UNREAD_SOURCE";

/** The band of each exercise bike dimension. */
export const EXERCISE_BIKE_BANDS: Readonly<
  Record<AutoMovieArchetypeExerciseBike.Dimension, IAutoMovieArchetypeBand>
> = {
  saddleHeight: AutoMovieArchetypeBand.metres(
    0.8,
    1.05,
    EXERCISE_BIKE_UNREAD_SOURCE,
    true,
  ),
  handlebarHeight: AutoMovieArchetypeBand.metres(
    0.95,
    1.2,
    EXERCISE_BIKE_UNREAD_SOURCE,
    true,
  ),
  handlebarWidth: AutoMovieArchetypeBand.metres(
    0.45,
    0.55,
    EXERCISE_BIKE_UNREAD_SOURCE,
    true,
  ),
  saddleWidth: AutoMovieArchetypeBand.metres(
    0.14,
    0.18,
    EXERCISE_BIKE_UNREAD_SOURCE,
    true,
  ),
  crank: AutoMovieArchetypeBand.metres(
    0.165,
    0.175,
    "the common 165 to 175 mm crank arms; the Peloton manual read gives no crank length",
    true,
  ),
  mass: AutoMovieArchetypeBand.of("kg", 61, 61, EXERCISE_BIKE_PELOTON_SOURCE),
};
