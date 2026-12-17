import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBall } from "../../sport/equipment/AutoMovieArchetypeBall";

/**
 * The recorded units of each dimension.
 */
export const BALL_BUILD_UNITS: Readonly<
  Record<AutoMovieArchetypeBall.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  length: "m",
  mass: "kg",
};
