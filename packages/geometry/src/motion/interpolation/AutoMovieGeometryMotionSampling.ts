import type {
  AutoMovieMotionLoop,
  AutoMovieMotionSampleSide,
  IAutoMovieConstraintError,
  IAutoMovieMinimumJerk,
  IAutoMovieMotionInterval,
  IAutoMovieMotionTimePlacement,
  IAutoMovieResult,
} from "@automovie/interface";

/** The step at which motion is read, clip clock types and normalized rest-to-rest interpolation. */
export namespace AutoMovieGeometryMotionSampling {
  /**
   * Greatest number of seconds between two readings of a movement that is judged as it is seen.
   *
   * It is one picture of a film with 30 in a second. What changes and changes back within one
   * picture is passed over.
   */
  export const FRAME_STEP: number = 1 / 30;

  /** A constraint on the source clock, its placement or its window. */
  export type PlaybackTimeFailure = "interval" | "scale" | "loop";

  /** A playback constraint and the clock rule that owns it. */
  export interface IPlaybackTimeError extends IAutoMovieConstraintError {
    cause: PlaybackTimeFailure;
  }

  /** The bound playback clock or the findings that prevent binding it. */
  export type PlaybackTimeResult<T> = IAutoMovieResult<T, IPlaybackTimeError, null>;

  /** Select a source-side reader before sampling parent seconds. */
  export interface IBindPlaybackSide {
    /** Bind the reader of the source second for one sampling `side`. */
    (side: AutoMovieMotionSampleSide): (t: number) => IPlaybackSecond;
  }

  /** Source domain and presentation in parent seconds. */
  export interface IPlaybackTime {
    /** The source's domain, source seconds. */
    readonly source: IAutoMovieMotionInterval;

    /** Maps source seconds to parent seconds. */
    readonly placement: IAutoMovieMotionTimePlacement;

    /** How the source repeats past its domain. */
    readonly loop: AutoMovieMotionLoop;

    /** Display window with a separately readable closing instant. */
    readonly parent: IAutoMovieMotionInterval;

    /** Approach for a point window, with `"after"` as the default. */
    readonly pointSide?: "before" | "after";
  }

  /** Selected source state and clock differential. */
  export interface IPlaybackSecond {
    /** The selected source second. */
    readonly time: number;

    /** The side the source is read from at `time`. */
    readonly side: AutoMovieMotionSampleSide;

    /**
     * Source seconds per parent second, zero on a hold. Undefined when the
     * requested two-sided differential crosses a clock boundary.
     */
    readonly rate: number | undefined;
  }

  /** Displacement and derivatives with respect to normalized time. */
  export interface IMinimumJerk {
    /** Displacement, rate and acceleration together. */
    profile: (u: number) => IAutoMovieMinimumJerk.IProfile;

    /** Displacement alone, held at the endpoints. */
    share: (u: number) => number;

    /** First derivative, zero outside the movement. */
    rate: (u: number) => number;
  }
}
