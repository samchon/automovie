import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";

/** Units of each assembled water polo goal reference figure. */
export const WATER_POLO_GOAL_UNITS: Readonly<
  Record<AutoMovieArchetypeWaterPoloGoal.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  bar: "m",
  depth: "m",
  mass: "kg",
  drop: "m",
  run: "m",
  slope: "m",
};
