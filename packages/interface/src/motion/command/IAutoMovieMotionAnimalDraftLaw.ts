/**
 * Tow a cart on the clock of a previous legged movement.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionAnimalDraftLaw {
  /** The hitch and tow operation. */
  readonly type: "animalDraft";

  /** Id of an earlier legged movement, retaining its entire outcome. */
  readonly movement: string;

  /** Name of the cart and hitch binding. */
  readonly cart: string;
}
