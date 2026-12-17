/** Prepare a bound movement of something other than a person. */
export interface IAutoMovieMotionMovementLaw {
  /** The movement operation. */
  readonly type: "movement";

  /** Name of the movement binding. */
  readonly movement: string;
}
