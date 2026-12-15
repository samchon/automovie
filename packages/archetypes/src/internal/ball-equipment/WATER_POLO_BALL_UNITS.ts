import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeWaterPoloBall } from "../../sport/equipment/AutoMovieArchetypeWaterPoloBall";

/** Units of the water polo ball's cited regulation dimensions. */
export const WATER_POLO_BALL_UNITS: Readonly<
  Record<
    AutoMovieArchetypeWaterPoloBall.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  circumference: "m",
  mass: "kg",
};
