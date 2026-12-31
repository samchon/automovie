import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/**
 * A wall, named by what lies on its two sides.
 *
 * The wall's frame has `+Z` from `from` toward `to`, `+Y` up and `+X` along it.
 */
export interface IAutoMovieEnvironmentWallReference {
  /** The room on one side. */
  from: string;

  /** The room on the other, or `null` for the outdoors. */
  to: string | null;

  /**
   * The literal name of a shared edge on this level, or the piece of wall
   * between two points of the plan, needed only where the two
   * sides share more than one straight wall. Its direction means nothing. Where its
   * ends lie on two walls that a chain of such walls joins, it names the shorter
   * chain between them with both, which is how a curved wall is named.
   */
  edge?: string | IAutoMovieEnvironmentWallReference.IEdge;
}
export namespace IAutoMovieEnvironmentWallReference {
  /** A piece of a wall's centre line. */
  export interface IEdge {
    /** One end. */
    from: IAutoMovieEnvironmentPlanPoint;

    /** The other end. */
    to: IAutoMovieEnvironmentPlanPoint;
  }
}
