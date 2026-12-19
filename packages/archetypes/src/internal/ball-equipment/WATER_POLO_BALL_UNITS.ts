import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";

/** Units of the water polo ball's cited regulation dimensions. */
export const WATER_POLO_BALL_UNITS: Readonly<
  Record<AutoMovieArchetypeWaterPoloBall.Dimension, AutoMovieModelUnit>
> = {
  circumference: "m",
  mass: "kg",
};
