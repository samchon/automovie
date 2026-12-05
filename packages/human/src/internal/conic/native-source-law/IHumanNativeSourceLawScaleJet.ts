import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * The scale's value and its first two derivatives in an outline's own
 * parameter, per direction (depth, breadth).
 */
export interface IHumanNativeSourceLawScaleJet {
  value: AutoMovieVector2Tuple;
  first: AutoMovieVector2Tuple;
  second: AutoMovieVector2Tuple;
}
