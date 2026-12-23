import type { IAutoMovieMotionLeggedDuration } from "./IAutoMovieMotionLeggedDuration";
import type { IAutoMovieMotionLeggedTrajectoryEnd } from "./IAutoMovieMotionLeggedTrajectoryEnd";
import type { IAutoMovieMotionMovementLeggedAct } from "./IAutoMovieMotionMovementLeggedAct";

/**
 * Ordered poses whose timing can depend on the compiled trajectory.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionMovementLeggedSpans
  extends IAutoMovieMotionMovementLeggedAct.ISubject {
  readonly type: "leggedSpans";
  /**
   * Consecutive intervals starting at the movement's start.
   *
   * @minItems 1
   */
  readonly spans: readonly IAutoMovieMotionMovementLeggedSpans.ISpan[];
  /**
   * Postures in strictly increasing resolved time.
   *
   * @minItems 2
   */
  readonly keys: readonly IAutoMovieMotionMovementLeggedSpans.IKey[];
}

export namespace IAutoMovieMotionMovementLeggedSpans {
  /** Each interval must advance the clock after resolution. */
  export type ISpan =
    | IAutoMovieMotionLeggedDuration
    | IAutoMovieMotionLeggedTrajectoryEnd;

  /** Position a key at an elapsed fraction of one span. */
  export interface IKey extends IAutoMovieMotionMovementLeggedAct.IKey {
    /**
     * Zero-based index in spans.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly span: number;
  }
}
