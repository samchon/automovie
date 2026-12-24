import type { IAutoMovieDirections } from "@automovie/interface";

/** The six directions between two frames, in the order in which all tables list them. */
export const DIRECTIONS: readonly (keyof IAutoMovieDirections)[] = [
  "x",
  "y",
  "z",
  "turnX",
  "turnY",
  "turnZ",
];
