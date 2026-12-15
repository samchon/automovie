import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A ray's distance to a wall, mm, or null where it meets none. */
export type HumanRootCast = (
  origin: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
) => number | null;
