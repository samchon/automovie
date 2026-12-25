import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";

/** The unit of each size of a field goal. */
export const FIELD_GOAL_UNITS: Readonly<
  Record<AutoMovieArchetypeFieldGoal.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  bar: "m",
  lean: "m",
  slope: "m",
  mass: "kg",
};
