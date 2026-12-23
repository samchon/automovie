import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

/** Put a way and its timing together. */
export namespace AutoMovieKinematicsPathPlaying {
  /** What is asked. */
  export interface IProps {
    /** Place over the way's own parameter from 0 to 1. */
    readonly place: IAutoMovieStagedCurve;

    /** Attitude over the parameter, or `null`. */
    readonly attitude: IAutoMovieStagedCurve | null;

    /**
     * Degrees to the left between the way and the frame over the seconds since the
     * begin, or `null` for none. It turns the attitude about the way's up direction.
     */
    readonly heading: IAutoMovieStagedCurve | null;

    /**
     * Degrees about the forward axis over the seconds since the begin, the lean that
     * balances weight and turning, or `null` for none. It follows the heading.
     */
    readonly bank: IAutoMovieStagedCurve | IBalanced | null;

    /** The parameter over the seconds since the begin. */
    readonly progress: IAutoMovieStagedCurve;

    /** The second at which it begins. */
    readonly begin: number;

    /** Greatest error of a place and of an attitude. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /** A lean at which weight and turning press straight into the support. */
  export interface IBalanced {
    /** The variant. */
    readonly type: "balanced";

    /**
     * Acceleration of free fall, metres per second squared.
     *
     * @exclusiveMinimum 0
     */
    readonly fall: number;
  }

  /** The way over time. */
  export interface IPlayed {
    /** Place over seconds. */
    readonly place: IAutoMovieStagedCurve;

    /** Attitude over seconds, or `null`. */
    readonly attitude: IAutoMovieStagedCurve | null;

    /**
     * Greatest speed at which the bank changes, degrees per second, or `null` without a
     * bank. A way whose bank has a limit takes longer when this is above it.
     */
    readonly roll: number | null;

    /** Greatest error, proven over the whole time. */
    readonly error: Pick<IAutoMovieTolerance, "distance" | "angle">;
  }

  /**
   * Write a way that is passed in a certain time as cubics of the seconds.
   *
   * A cubic of a cubic is none, so the answer is an approximation with a stated
   * bound. It meets place and speed exactly at the seconds at which either curve
   * has a knot, and between them it adds as many pieces as the tolerance needs.
   *
   * Playback then evaluates one curve and no second one behind it. It reads no rig
   * and refuses only a tolerance of 0 and a heading or a bank without an attitude. The cost grows with the pieces.
   */
  export function play(props: IProps): IAutoMovieStagingResult<IPlayed> {
    // @todo Join place and speed at every knot of both curves, bound the error of
    // each piece from the fourth rate and cut where it is too large. Every path
    // needs its place over seconds.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsPathPlaying.play", props);
  }
}
