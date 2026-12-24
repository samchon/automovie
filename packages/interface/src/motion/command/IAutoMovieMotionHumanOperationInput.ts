/**
 * Time the same named operand used by the part.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanOperationInput {
  readonly type: "input";
  readonly name: string;
}
