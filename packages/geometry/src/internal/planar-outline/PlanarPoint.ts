import type {
  AutoMovieVector2Tuple,
  IAutoMovieVector2,
} from "@automovie/interface";

/** A place in a plane, by names or by order. */
export type PlanarPoint = IAutoMovieVector2 | Readonly<AutoMovieVector2Tuple>;
