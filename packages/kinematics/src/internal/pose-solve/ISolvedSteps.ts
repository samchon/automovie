import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPoseState } from "./IPoseState";

/** What a search has found. */
export interface ISolvedSteps {
  /** The best pose by the order of the ranks. */
  readonly state: IPoseState;

  /** Rounds that were done. */
  readonly rounds: number;

  /** Why it ended, as the solved pose tells it. */
  readonly stopped: AutoMovieKinematicsPoseSolve.ISolved["stopped"];

  /** Whether the steps also came to rest, so that nothing near is easier. */
  readonly eased: boolean;

  /**
   * Whether it ended where the stronger wishes are met and what is missed contradicts them. The
   * ranks have not shared out yet what is left. Absent, not.
   */
  readonly contradicts?: boolean;
}
