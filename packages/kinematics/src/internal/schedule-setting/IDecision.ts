import type { ILockChange } from "../joint-keeping/ILockChange";
import type { ITieChange } from "../joint-keeping/ITieChange";

/** The end of a leg: a second at which something is decided. */
export interface IDecision {
  /** The second. */
  readonly second: number;

  /**
   * What is decided there, in the order in which it is taken: events, then moments that call
   * something off, then choices, then cycles that end with their pass.
   */
  readonly moments: readonly IDecision.IMoment[];

  /** Locks whose condition begins or ceases to hold there. */
  readonly locks: readonly ILockChange[];

  /** Ties of rigs that engage, let go or turn back there. Absent, none. */
  readonly ties?: readonly ITieChange[];
}
export namespace IDecision {
  /** What a moment decides. */
  export type Kind = "event" | "cut" | "choice" | "run";

  /** One moment at which something is decided. */
  export interface IMoment {
    /** What it decides. */
    readonly type: Kind;

    /** Its number. */
    readonly moment: number;
  }
}
