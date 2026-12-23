import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type { AutoMoviePhysicsClearancePreparing, AutoMoviePhysicsClearanceProof } from "@automovie/physics";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Give the links of a movement as the proof of distances reads them. */
export namespace AutoMovieKinematicsLinkTravel {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The movement. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Numbers of the bodies. What holds one of them is added. */
    readonly bodies: Int32Array;

    /** Seconds in which no body changes its holder. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** The links with their movement. */
  export interface ITravel {
    /** All links in one list, a carrier before what it carries. */
    readonly links: readonly AutoMoviePhysicsClearancePreparing.ILink[];

    /** Number of the first link of each body, by the body's number, or -1. */
    readonly first: Int32Array;

    /** Seconds at which a curve has a knot. A bound holds within one span of them. */
    readonly knots: Float64Array;

    /** Place all links at a second, given as the only parameter. */
    readonly place: AutoMoviePhysicsClearanceProof.IProps["place"];

    /** Bound the movement of each link against its carrier between two seconds. */
    readonly vary: AutoMoviePhysicsClearanceProof.IProps["vary"];
  }

  /**
   * Prepare places and bounds of all links over an interval.
   *
   * Both functions follow from the curves alone and give the same numbers in any
   * order of calls. The bound is that of the way which a joint covers and not of the
   * straight distance between two seconds, so a turn there and back is counted.
   *
   * It refuses an interval in which a body changes its holder. A reading costs one
   * step for each link.
   */
  export function prepare(props: IProps): IAutoMovieStagingResult<ITravel> {
    // @todo Number the links of the bodies and their holders, place them from the
    // curves and bound each joint by the turning points of its pieces. The check of
    // a movement, the search for a way and the judge ask distances over time.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsLinkTravel.prepare", props);
  }
}
