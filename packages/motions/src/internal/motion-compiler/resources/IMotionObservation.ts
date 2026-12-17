import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionTransformChannel,
} from "@automovie/interface";

/**
 * Evidence supplied by the owner after activation. A version is meaningful
 * only for the same resource and binding lifetime. A revision alone cannot
 * equate two independent resources. Live observations use distinct identities.
 */
export interface IMotionObservation {
  /** @minimum 0 */
  readonly identity: number;
  readonly generation: number;
  /** Actual film extent and limit at a discontinuity, when resolved. */
  readonly interval?: IAutoMovieMotionInterval;
  /** Film second of a point event, independent of any enclosing window. */
  readonly instant?: number;
  /**
   * Index into the original clock for a projected child argument.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly cut?: number;
  /** Resolved source and destination of an already prepared transform. */
  readonly channel?: IAutoMovieMotionTransformChannel;
  readonly side?: "before" | "both" | "after";
  /** Source to root, preserving frame identity and revision at each step. */
  readonly frames?: readonly (readonly [identity: number, generation: number])[];
  /** Separate destination ancestry for oriented transforms. */
  readonly destination?: readonly (readonly [identity: number, generation: number])[];
}
