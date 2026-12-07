import type { IPart } from "./IPart";

/**
 * One beat's move: a limb up to its `n`-th new rung.
 */
export interface IMove {
  part: IPart;
  n: number;

  /**
   * The limb's place in `ORDER`.
   */
  i: number;
}
