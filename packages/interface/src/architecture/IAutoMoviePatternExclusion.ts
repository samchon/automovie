import type { IAutoMoviePatternPoint } from "./IAutoMoviePatternPoint";

/**
 * One convex face-local area a pattern must leave uncovered.
 *
 * It applies to every zone of the pattern. Surface pattern generation rejects
 * a blank or repeated id, a polygon whose convex hull does not keep
 * every authored point (a reflex corner, an interior, repeated or collinear
 * point), and when two exclusions overlap by more than `1e-12` m². A piece an
 * exclusion reaches reports the area it lost as `punchedArea` and what is left
 * of it as `pieces`.
 */
export interface IAutoMoviePatternExclusion {
  /** Stable exclusion id, unique inside one pattern. */
  id: string;

  /**
   * Convex face-local polygon of at least three non-collinear points.
   *
   * @minItems 3
   */
  polygon: IAutoMoviePatternPoint[];
}
