import type { IPushed } from "./IPushed";

/** A goal that strikes a body whose departure is stated. */
export interface ILedStrike {
  /** Number of the goal. */
  readonly statement: number;

  /** What the struck body needs from it. */
  readonly pushed: IPushed;
}
