import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const WALL_UNITS: Readonly<
  Record<AutoMovieArchetypeWall.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  thickness: "m",
  mass: "kg",
  fractureEnergy: "J",
};
