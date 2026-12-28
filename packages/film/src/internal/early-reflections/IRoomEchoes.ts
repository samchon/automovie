import type { IAutoMovieVector3 } from "@automovie/interface";

/** The first reflections of one sound in a room. */
export interface IRoomEchoes {
  /** Every reflection that reaches the listener, at least one. */
  readonly paths: readonly IRoomEchoes.IPath[];

  /** Most faces that a sound may have met on its way in `paths`. */
  readonly order: number;

  /** Metres per second in the air of the room. */
  readonly speedOfSoundMetersPerSecond: number;
}

/** Members of the first reflections of a sound. */
export namespace IRoomEchoes {
  /** One way from the source over the faces of the room to the listener. */
  export interface IPath {
    /**
     * Where the source seems to stand: its mirror image in the faces. It lies as
     * far from the listener as the way is long, in the direction from which the
     * sound arrives.
     */
    readonly image: IAutoMovieVector3;

    /** What each face on the way takes. */
    readonly losses: readonly ILoss[];
  }

  /** What one reflection leaves of a sound. */
  export interface ILoss {
    /** Level after the reflection over the one before it, at a frequency. */
    readonly decibels: (hz: number) => number;
  }

  /**
   * Accounting of echo paths omitted while mixing because their summed
   * certified peak amplitude stays strictly below half a step of the delivered
   * 16-bit PCM sample depth (`ECHO_OMISSION_PEAK_BOUND = 1 / 65536`).
   */
  export interface IOmission {
    /** Number of paths left out of the sample mix. */
    readonly omittedPaths: number;

    /** Summed certified peak amplitude upper bound of all omitted paths. */
    readonly omittedPeakBound: number;
  }
}
