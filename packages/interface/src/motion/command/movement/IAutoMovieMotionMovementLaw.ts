/**
 * Prepare a bound movement of something other than a person.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionMovementLaw {
  /** The movement operation. */
  readonly type: "movement";

  /** Name of the movement binding. */
  readonly movement: string;
}
