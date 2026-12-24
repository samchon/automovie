import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";

/** Each bowling lane dimension's unit. */
export const BOWLING_LANE_UNITS: Readonly<
  Record<AutoMovieArchetypeBowlingLane.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  spacing: "m",
  headpin: "m",
  pit: "m",
  approach: "m",
  foulLine: "m",
  gutter: "m",
  gutterDrop: "m",
  slab: "m",
  spot: "m",
  inlay: "m",
  mass: "kg",
};
