import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * What the lines of a loop do at an end mark over an interval of phase that no knot divides.
 *
 * Both rows are the four controls of a cubic in the interval's own parameter, so their convex
 * hull holds every value over it.
 */
export interface IDrawnEnclosure {
  /** Where the lines pass the end mark, metres. */
  readonly place: readonly AutoMovieVector2Tuple[];

  /** How the lines move there for each metre of station. */
  readonly drift: readonly AutoMovieVector2Tuple[];

  /** Distance by which a line may move beside its `drift`, where the mark beside the end is a guide's. */
  readonly radius: number;
}
