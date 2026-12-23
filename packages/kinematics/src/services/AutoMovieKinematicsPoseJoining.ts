import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

/** Join solved poses to curves whose error is known. */
export namespace AutoMovieKinematicsPoseJoining {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** Seconds that the curves cover. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * Seconds that have to be knots: every change, event and begin of a relation
     * within the interval, besides both of its ends.
     */
    readonly knots: Float64Array;

    /**
     * Curves on which the result lies as a correction, or `null` when the result
     * is the whole motion. A correction is nothing, with no rate, at both ends.
     */
    readonly base: readonly IAutoMovieResolvedPieces[] | null;

    /** The roots and coordinates that get curves. */
    readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];

    /**
     * The relation in whose frame each body's root is curved, by body: its
     * number, or -1 for the world. A held body so keeps its place between knots.
     */
    readonly holders: Int32Array;

    /**
     * Solve the pose at a second. It is asked for each second once, in rising
     * order within a round, and must give the same pose for the same second.
     */
    readonly read: (second: number, side: AutoMovieCompilerSide) => IAutoMovieStagingResult<IAutoMovieResolvedPose>;

    /** Greatest error between knots, of every frame that a relation joins. */
    readonly tolerance: IAutoMovieTolerance;

    /** How often an interval between two knots may be halved. */
    readonly halvings: number;
  }

  /** The curves that were found. */
  export interface IJoined {
    /** One entry for each body with an unknown. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Seconds at which a pose was read. */
    readonly seconds: Float64Array;

    /** Greatest distance between a curve and the pose read for its test, metres. */
    readonly distance: number;

    /** Greatest turn between them, degrees. */
    readonly angle: number;

    /** Intervals that still miss the tolerance after all halvings. */
    readonly open: readonly IAutoMovieMotionInterval[];
  }

  /**
   * Read as few poses as the tolerance needs and join them by cubics.
   *
   * It begins with the stated knots, joins them with continuous value and rate,
   * and reads the pose in the middle of each interval. Where the curve differs
   * by more than the tolerance the middle becomes a knot. The difference is
   * measured at the frames that relations join, not at coordinates, so a small
   * error of a joint far from an end counts by what it does there.
   *
   * At a change the left and the right side are read apart, so a jump of a rate
   * stays a jump and is not smoothed away. The knots do not depend on any frame
   * rate.
   *
   * An interval that uses up its halvings is listed in `open` and is no success.
   * A refusal of `read` is handed on with its second. The number of poses is the
   * greatest cost of a staging, and this is the only place that decides it.
   */
  export function join(props: IProps): IAutoMovieStagingResult<IJoined> {
    // @todo Fit cubics to the poses at the knots, test the middle of each
    // interval at the joined frames and halve where the error is too large. The
    // player needs curves in place of solves, and an edit reads only the seconds
    // between the knots that it reaches.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsPoseJoining.join", props);
  }
}
