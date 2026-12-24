import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";

/**
 * Each dimension's unit.
 */
export const BALL_BUILD_UNITS: Readonly<
  Record<AutoMovieArchetypeBall.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  circumference: "m",
  length: "m",
  wall: "m",
  rebound: "m",
  mass: "kg",
};
