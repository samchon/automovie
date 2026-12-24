import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";

/**
 * Each dimension's unit, metres for lengths and kilograms for mass.
 */
export const GOAL_BUILD_UNITS: Readonly<
  Record<AutoMovieArchetypeGoal.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  bar: "m",
  board: "m",
  thickness: "m",
  ring: "m",
  offset: "m",
  post: "m",
  lean: "m",
  slope: "m",
  mass: "kg",
};
