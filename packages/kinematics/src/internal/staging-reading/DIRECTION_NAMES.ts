import type { IAutoMovieDirections } from "@automovie/interface";

/** The six directions between two frames, in the order of their fields. */
export const DIRECTION_NAMES: readonly (keyof IAutoMovieDirections)[] = [
  "x",
  "y",
  "z",
  "turnX",
  "turnY",
  "turnZ",
];
