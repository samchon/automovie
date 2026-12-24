import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieTolerance } from "../term/IAutoMovieTolerance";

/** What a fit kept of a recording and what it changed. */
export interface IAutoMovieClipFitReport {
  /** Factor on lengths. */
  readonly scale: number;

  /** Seconds of the staging for one second of the recording. */
  readonly pace: number;

  /** `scale / pace²`: 1 when a fall in it stays true under the same weight. */
  readonly gravity: number;

  /** Greatest error of the keys at the seconds of the recording. */
  readonly error: IAutoMovieTolerance;

  /** Number of keys that were written. */
  readonly keys: number;

  /** Tracks that were left out, with the greatest change that is lost. */
  readonly omitted: readonly IAutoMovieClipFitReport.IOmitted[];

  /** Coordinates that the rig's ranges cut. */
  readonly clipped: readonly IAutoMovieClipFitReport.IClipped[];

  /** Attitudes that the joints of the rig cannot take. */
  readonly residual: readonly IAutoMovieClipFitReport.IResidual[];

  /** Touches with what still moved in the recording while they held. */
  readonly contacts: readonly IAutoMovieClipFitReport.IContact[];

  /**
   * How far the last pose is from the first one, for a recording that repeats,
   * else `null`.
   */
  readonly seam: IAutoMovieTolerance | null;
}
export namespace IAutoMovieClipFitReport {
  /** One track that was left out. */
  export interface IOmitted {
    /** Id of the node. */
    readonly node: string;

    /** Which track of it. */
    readonly path: string;

    /** Why: no entry names it, or the rig has no size or no slide there. */
    readonly reason: "unmapped" | "scale" | "slide";

    /** Greatest change of the track, in its unit. */
    readonly most: number;
  }

  /** One coordinate that was cut. */
  export interface IClipped {
    /** The coordinate. */
    readonly coordinate: IAutoMovieRigCoordinate;

    /** By how much at most, in its unit. */
    readonly most: number;

    /** Second of the recording. */
    readonly at: number;
  }

  /** One link whose attitude could not be reached. */
  export interface IResidual {
    /** Link of the rig. */
    readonly link: string;

    /** Greatest difference, degrees. */
    readonly most: number;

    /** Second of the recording. */
    readonly at: number;
  }

  /** One touch. */
  export interface IContact {
    /** Id of the map's entry. */
    readonly id: string;

    /** Seconds of the recording. */
    readonly spans: readonly IAutoMovieMotionInterval[];

    /** Metres that it slid in the recording at most. */
    readonly slide: number;

    /** Metres that it left the support at most. */
    readonly lift: number;

    /**
     * Greatest speed along the normal with which it arrived, metres per second of the
     * staging. A hard touch in the recording needs it as the speed of the relation's
     * begin.
     */
    readonly arrives: number;
  }
}
