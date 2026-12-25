import type { IAutoMovieStagingReportRound } from "@automovie/interface";

import type { IRetimed } from "./IRetimed";

/** The next times that a step asks for, or what is left when it asks for none. */
export interface IRetiming {
  /** The staging at its new times, or `null` when it stays. */
  readonly next: IRetimed | null;

  /**
   * What still asked for other times, because its rounds were used up or a declared second
   * allows none. Empty with new times, because the movement is then worked out again.
   */
  readonly rounds: readonly IAutoMovieStagingReportRound[];
}
