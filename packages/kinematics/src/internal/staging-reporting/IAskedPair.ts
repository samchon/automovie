import type { IPairLaw } from "./IPairLaw";

/** Two units of solids with what they have to keep. */
export interface IAskedPair {
  /** Number of one unit. */
  readonly a: number;

  /** Number of the other unit. */
  readonly b: number;
  readonly law: IPairLaw;
}
