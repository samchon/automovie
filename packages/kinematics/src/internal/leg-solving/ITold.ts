import type { IPasses } from "./IPasses";

/** A finding with the time and the bodies that it speaks of. */
export interface ITold {
  /** The finding, at its place in the declaration. */
  readonly finding: IPasses.IFinding;

  /**
   * The second that it speaks of, or else the one at which its statement begins: infinity for one
   * that never does. `null` when it speaks of no time and of no statement.
   */
  readonly second: number | null;

  /** Ids of the bodies whose movement it speaks of. Empty when it names none. */
  readonly bodies: readonly string[];
}
