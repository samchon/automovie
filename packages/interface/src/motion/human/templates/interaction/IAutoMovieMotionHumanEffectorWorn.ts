/**
 * A point of a prop the person wears: a glove's pocket, a shield strapped
 * to the forearm, a helmet's brow. It moves with the segment that wears it,
 * by the prop's wear offset, so the command that places it moves that
 * segment instead (the hand for a glove, the forearm for a strapped shield).
 * For a prop held in the hand, use `IHeld`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanEffectorWorn {
  /** The variant's tag. */
  type: "worn";
  /** The worn prop. */
  prop: string;
  /** The prop's site (a glove's pocket, a shield's boss); its origin when absent. */
  site?: string;
}
