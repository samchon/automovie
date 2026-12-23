import type { IAutoMovieMotionHumanPhases } from "../human/timing/IAutoMovieMotionHumanPhases";

/**
 * An operation declared together with the clock it runs on.
 *
 * Bind the clock as a sequence and the operation as an operand of the same
 * composition. Append phases to the clock to continue after the operation.
 *
 * @template Name The clock's phases.
 * @template Operation The operation whose instants the clock names.
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanTimedOperation<
  Name extends string,
  Operation,
> {
  /** The phases the operation's instants refer to. */
  readonly clock: IAutoMovieMotionHumanPhases.ISequence<Name>;

  /** The operation on that clock. */
  readonly operation: Operation;
}
