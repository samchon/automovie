import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import type { IKeyedRun } from "../joint-keeping/IKeyedRun";
import type { IHung } from "./IHung";

/** Targets that one freedom of a body meets one after the other without a hold between. */
export interface IApproachPlan {
  /** Number of the body. */
  readonly body: number;

  /** Its root, or the number of a coordinate. */
  readonly freedom: "root" | number;

  /** The second from which nothing else decides it. */
  readonly start: number;

  /**
   * The second from which something else decides it again: a base, the end of what leaves the
   * root open, or the end of the body.
   */
  readonly until: number;

  /** Whether it stands at `start`, because a statement keeps it from there on. */
  readonly stands: boolean;

  /**
   * The link in whose axes the way of a root is laid, because the body hangs on it from before `start` until behind
   * `until`, with the number of the target at which it hung there last before the way. Absent, the way lies in the world.
   */
  readonly hangs?: { readonly on: IHung["on"]; readonly from: number };

  /** The keys whose pace leads it through its targets, or `null` when each has an approach. */
  readonly paced: IKeyedRun | null;

  /** The targets in order of time, at least one unless `start` is itself one. */
  readonly meets: readonly IApproachPlan.IMeet[];
}
export namespace IApproachPlan {
  /** One target. */
  export interface IMeet {
    /** Number of the target in the list of all. */
    readonly target: number;

    /** Number of the statement whose approach counts. */
    readonly statement: number;

    /** When its movement runs. */
    readonly time: AutoMovieKinematicsApproachLaying.ITime;

    /** A provisional delay, before the departure rate of the preceding way is known. */
    readonly delay?: {
      readonly begin: number;
      readonly delayed: number;
      readonly room: number;
      readonly near: number;
    };

    /** Whether the author states the begin. */
    readonly isBeginStated: boolean;

    /** Movements of stated size on the same way. */
    readonly beside: readonly Omit<AutoMovieKinematicsApproachLaying.IBeside, "body" | "coordinate">[];
  }
}
