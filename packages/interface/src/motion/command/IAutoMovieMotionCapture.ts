import type { IAutoMovieMotionTransformChannel } from "./IAutoMovieMotionTransformChannel";

/** Hold a movement's root at one film instant while local articulation continues. */
export interface IAutoMovieMotionCapture {
  /** The operation to prepare. */
  readonly type: "capture";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Id of the legged movement or Ackermann drive supplying a root reader. */
  readonly movement: string;

  /** Name of the film second at which to read the root once. */
  readonly instant: string;

  /** Name of the opening film second of the hold. */
  readonly start: string;

  /** Name of the closing film second of the hold. */
  readonly end: string;

  /** Maps the movement's local frame to the frame named `world`, in metres. */
  readonly channel: IAutoMovieMotionTransformChannel;
}
