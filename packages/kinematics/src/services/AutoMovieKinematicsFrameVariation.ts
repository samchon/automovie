import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { boundFrameVariation } from "../internal/least-work/boundFrameVariation";
import type { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";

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

    /**
     * The relations that hold over the interval, for what the bodies of a common mass
     * carry. Absent, a frame on a common mass is refused.
     */
    readonly relations?: readonly AutoMovieKinematicsFrameReading.IRelation[];

    /**
     * Frames that belong to another movement than this one, and those on loose parts. Absent,
     * a frame with the rule `base` and one on a loose part are refused.
     */
    readonly tracks?: readonly AutoMovieKinematicsFrameReading.ITrack[];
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
   * A frame on a common mass has all four bounds, as the mean of those of the links. A
   * frame that a target or the mean of attitudes turns has only the first bound of its
   * axes, and the others are infinite. So is the first one where the frame can lose its
   * direction inside the interval, and a shorter interval may have one. A frame that stays
   * where it was does not move, and one of another movement or on a loose part moves as its own
   * curves do. The cost is one step for each link above the frames.
   *
   * A frame that is laid onto a surface has the first bound of its place while the line meets
   * one convex solid, and that of its axes while it stays on one flat face or on a ball or a
   * capsule. On a flat face that rests its place has all four. Where the line can pass over an
   * edge both are infinite, and where a shorter interval would not help it is refused, as it is
   * on a mesh and on a ground.
   */
  export function bound(props: IProps): IAutoMovieStagingResult<IVariation> {
    return boundFrameVariation(props);
  }
}
