import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Lay the way of each coordinate from one solved pose to the next one. */
export namespace AutoMovieKinematicsApproachLaying {
  /** What is asked. */
  export interface IProps {
    /** The state that is there at the begin, with its rates. */
    readonly from: IAutoMovieResolvedPose;

    /**
     * The solved pose at the wish. Its rates are the speeds with which it is passed,
     * and `null` is rest.
     */
    readonly to: IAutoMovieResolvedPose;

    /**
     * Poses between both that the way passes, in rising order of time. The caller
     * solves them where the way shall be straighter in space.
     */
    readonly between: readonly IBetween[];

    /** Seconds from the begin to the wish. */
    readonly interval: IAutoMovieMotionInterval;

    /** The roots and coordinates that move. All others keep their value. */
    readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];

    /**
     * Share of the time at which the speed is greatest.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly peak: number;

    /** Coordinates that take a time of their own. */
    readonly own: readonly IOwn[];
  }

  /** A pose on the way. */
  export interface IBetween {
    /** Its second. */
    readonly second: number;

    /** The pose. */
    readonly pose: IAutoMovieResolvedPose;
  }

  /** The time of one coordinate. */
  export interface IOwn {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate. */
    readonly coordinate: number;

    /** The second at which it begins. */
    readonly start: number;

    /** Its own share of the time at which it is fastest. */
    readonly peak: number;
  }

  /**
   * Write one rise and one fall of the speed for each coordinate.
   *
   * Every coordinate has the values of both poses at their seconds. It never goes
   * back on its way. With a speed at the wish it is the first part of a movement
   * that would come to rest behind it, and the curve goes on to that rest, so a
   * caller that lets it go on has it already. A root turns by the shortest way.
   *
   * It solves nothing and looks at no relation, so what the way passes through is
   * for others to find. A time that is too long for the speed at the wish is refused
   * with the longest one. The cost is a few pieces for each coordinate.
   */
  export function lay(props: IProps): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
    // @todo Write the movement as cubic pieces within the tolerance of their use,
    // with the speeds of both ends. Every movement between two targets that nobody
    // has keyed takes this way.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsApproachLaying.lay", props);
  }
}
