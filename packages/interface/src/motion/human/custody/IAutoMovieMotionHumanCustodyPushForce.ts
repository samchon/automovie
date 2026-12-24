/**
 * A stated resistance.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanCustodyPushForce {
  /** The variant's tag. */
  type: "force";

  /** Newtons along the travel, 0 or more. */
  newtons: number;
}
