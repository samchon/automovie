import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { boundFrameVariation } from "../internal/least-work/boundFrameVariation";

/** Bound how much a frame can change over an interval. */
export namespace AutoMovieKinematicsFrameVariation {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The movement. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** The frame. */
    readonly frame: IAutoMovieResolvedFrame;

    /** The frame from which it is seen, or `null` for the world. */
    readonly in: IAutoMovieResolvedFrame | null;

    /** Seconds within one piece of every curve above both frames. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** What the frame cannot exceed. Each has four numbers, for the first to the fourth rate. */
  export interface IVariation {
    /** Greatest length of each rate of its place, metres per second to that power. */
    readonly place: Float64Array;

    /**
     * Greatest length of each rate of any of its three unit axes, per second to
     * that power. The first is its turning speed in radians.
     */
    readonly axes: Float64Array;
  }

  /**
   * Give upper bounds of the rates of a frame from the curves above it.
   *
   * No rate at any second of the interval is above its bound. With the values and
   * rates at both ends, the fourth one bounds how far the frame can be from the
   * cubic between them, so a long piece is proven by its two ends. A shorter
   * interval gives a tighter bound. What moves both frames together adds nothing.
   *
   * A frame that a surface or a target decides has only the first bound, and the
   * others are infinite. The cost is one step for each link above the frames.
   */
  export function bound(props: IProps): IAutoMovieStagingResult<IVariation> {
    // @todo Bound the first rate of the frames that masses, midpoints, aims and
    // nearest points decide. They are refused until then, and what reads them stays
    // untested between two seconds.
    return boundFrameVariation(props);
  }
}
