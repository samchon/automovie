import type { IAutoMovieFootprint } from "../../../../geometry/primitive/IAutoMovieFootprint";
import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * A level floor a route keeps to, with the solids that stand on it.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanWalkableFloor {
  /** The floor's outline and its holes, in XZ. */
  area: IAutoMovieFootprint;

  /** World height of the floor, metres; 0 when absent. */
  ground?: number;

  /** The solids the route goes around or under; none when absent. */
  obstacles?: readonly IAutoMovieMotionHumanWalkableFloor.IObstacle[];

  /**
   * Metres kept between the route and every edge; the body's own breadth when
   * absent.
   *
   * @exclusiveMinimum 0
   */
  clearance?: number;
}

/** The parts of a walkable floor. */
export namespace IAutoMovieMotionHumanWalkableFloor {
  /** A solid on the floor. */
  export interface IObstacle {
    /** Four consecutive world corners in either winding. Their height is ignored. */
    footprint: readonly IAutoMovieVector3[];

    /** Lowest world height, metres; unbounded when absent. */
    bottom?: number;

    /** Highest world height, metres; unbounded when absent. */
    top?: number;
  }
}
