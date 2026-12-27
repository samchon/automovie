import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPoseProblem } from "./IPoseProblem";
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

  /** Set beside `contradicts` where the stronger wishes leave no freedom in what is missed, so there is nothing to share out. */
  readonly fixed?: true;

  /**
   * The problem with the joints counted whole, where the first step has shown that stronger wishes contradict
   * those for joints. The state is one of it then. Absent, what was asked is what was solved.
   */
  readonly shared?: IPoseProblem;
}
