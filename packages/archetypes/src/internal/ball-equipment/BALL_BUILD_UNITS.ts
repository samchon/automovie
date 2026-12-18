import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBall } from "../../sport/equipment/AutoMovieArchetypeBall";

/**
 * Each dimension's unit.
 */
export const BALL_BUILD_UNITS: Readonly<
  Record<AutoMovieArchetypeBall.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  length: "m",
  mass: "kg",
};
