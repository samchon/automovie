import type { IMomentRow } from "./IMomentRow";

/** What moments at a share ask of the time between two moments around them. */
export interface IShareNeed {
  /** The bound on that time. */
  readonly row: IMomentRow;

  /** Number of the duration from which it follows, -1 for the floor. */
  readonly duration: number;

  /** Whether other times bear a part of the same need. */
  readonly split: boolean;
}
