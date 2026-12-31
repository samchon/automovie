import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

/** What a group shares with all groups that a chain of holds links to it, and its own holds. */
export interface IMassConnection {
  /** Numbers of the linked groups with this one, rising. */
  readonly members: readonly number[];

  /** Seconds at which a phase or a hold of a linked group begins or ends, rising. Empty without a hold. */
  readonly borders: readonly number[];

  /** Seconds within which rounding can part two equal borders. */
  readonly near: number;

  /** The holds that name this group on either side. */
  readonly holds: readonly AutoMovieKinematicsMassMovement.IHold[];
}
