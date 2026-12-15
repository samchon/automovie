import type { IAutoMovieAttachAction } from "../../harness/IAutoMovieAttachAction";

/**
 * One validated `attachTo` job: the coupling and its source action index.
 *
 * A job exists only when the parent is a staged node whose rig has the named
 * bone, and the offset has a finite position and unit rotation. Coupling bakes
 * the child's follow clip from its jobs, ordered by `action.start`, then by
 * ascending `index`.
 */
export interface IAutoMovieAttachJob {
  /** Validated attachment action; the same object as in the shot's actions. */
  action: IAutoMovieAttachAction;

  /**
   * Position of the action in the shot's `actions` list, stamped on its handoff
   * events as `actionIndex`.
   */
  index: number;
}
