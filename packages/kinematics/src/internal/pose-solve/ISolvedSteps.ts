import type { IPoseState } from "./IPoseState";

/** What a search has found. */
export interface ISolvedSteps {
  /** The best pose by the order of the ranks. */
  readonly state: IPoseState;

  /** Rounds that were done. */
  readonly rounds: number;

  /** Whether no further step improves any wish. */
  readonly settled: boolean;

  /** Whether the steps also came to rest, so that nothing near is easier. */
  readonly eased: boolean;
}
