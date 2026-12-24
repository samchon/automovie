import type { IAutoMovieStagingAddress } from "@automovie/interface";

/** What is known of the choices and the cycles that only times and poses can decide. */
export interface IReadingDecisions {
  /**
   * Numbers of the groups that can be taken, in the order of the choice. `null` while
   * nothing has decided them.
   */
  readonly groups: (
    choice: IAutoMovieStagingAddress,
    ids: readonly string[],
  ) => readonly number[] | null;

  /**
   * Passes that a cycle until a moment ran. `null` while nothing has decided them.
   *
   * @param beside Whether one more begin of a pass measures the last one, for members with a phase.
   */
  readonly ran: (
    cycle: IAutoMovieStagingAddress,
    beside: boolean,
  ) => number | null;

  /** The passes that such a cycle can need. `null` before they were counted. */
  readonly needed: (cycle: IAutoMovieStagingAddress) => number | null;
}
