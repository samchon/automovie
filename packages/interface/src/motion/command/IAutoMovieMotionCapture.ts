import type { IAutoMovieMotionTransformChannel } from "./IAutoMovieMotionTransformChannel";

/** Hold a movement's root at one film instant while local articulation continues. */
export interface IAutoMovieMotionCapture {
  /** The operation to prepare. */
  readonly type: "capture";

  /** Authored diagnostic location. */
  readonly source: string;

  /**
   * Earlier legged movement or Ackermann drive supplying a root reader.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly movement: number;

  /** Name of the film second at which to read the root once. */
  readonly instant: string;

  /** Name of the opening film second of the hold. */
  readonly start: string;

  /** Name of the closing film second of the hold. */
  readonly end: string;

  /** Maps the movement's local frame to the frame named `world`, in metres. */
  readonly channel: IAutoMovieMotionTransformChannel;
}
