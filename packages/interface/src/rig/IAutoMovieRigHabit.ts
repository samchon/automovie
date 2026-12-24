import type { IAutoMovieQuantity } from "../staging/term/IAutoMovieQuantity";

/**
 * A rest value that belongs to the body and not to an act, such as the period
 * of a rhythm at rest or the amplitude of a sway.
 *
 * No solve reads it. Whoever writes a staging for the rig reads it and states
 * the number in a statement.
 */
export interface IAutoMovieRigHabit {
  /** Id among the habits. */
  readonly id: string;

  /** The value. */
  readonly quantity: IAutoMovieQuantity;
}
