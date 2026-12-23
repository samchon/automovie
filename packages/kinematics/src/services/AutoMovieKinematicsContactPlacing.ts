import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Choose the values that relations keep for their whole time. */
export namespace AutoMovieKinematicsContactPlacing {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /**
     * The movement of the bodies that carry the ends: their ways, their bases or
     * the movement of their mass. A body without an entry stands where it begins.
     */
    readonly pieces: readonly IAutoMovieResolvedPieces[];
  }

  /** What one relation keeps. */
  export interface IPlace {
    /** Number of the statement. */
    readonly statement: number;

    /**
     * The values of the six directions from `a` to `b`: x, y and z in metres,
     * then the three turns in degrees. Not a number where a direction is not
     * chosen here.
     */
    readonly values: Float64Array;

    /** Second whose place on the way decided them. */
    readonly at: number;

    /** Metres from the place that would rest to the one that was chosen. */
    readonly moved: number;

    /** What moved it, or `null` when nothing did or the surface alone. */
    readonly by: IAutoMovieStagingOpponent | null;
  }

  /**
   * Choose the value of every direction that rests, once for its interval.
   *
   * The choice is the place at which the end would rest under its carrier in the
   * middle of the interval, brought onto the surface that it meets and into what
   * the chain can reach at the begin and at the end. A base that moves the end
   * near that surface decides instead of the rest place. A place that another
   * relation has already taken, or that lies beyond the border of the surface,
   * is moved by the least distance.
   *
   * So a contact stands still from its begin to its end, and the steps follow
   * from the way, from the times and from the rig. No length of a step is stated
   * anywhere. A chain without a rest place is refused as `missing`, and a surface
   * without room within reach as `missed` with the distance.
   *
   * The cost grows with the relations that rest.
   */
  export function place(props: IProps): IAutoMovieStagingResult<readonly IPlace[]> {
    // @todo Read each carrier in the middle of the interval, put the end's rest
    // place onto the met surface and check its reach at both ends. A moving body
    // finds its next supports with it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsContactPlacing.place", props);
  }
}
