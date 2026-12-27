import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPlacedUnknown } from "../least-work/IPlacedUnknown";
import type { growOpenSet } from "../least-work/growOpenSet";

/**
 * Dependencies and decisions for one reading at one set of seconds. A row of the plan is
 * addressed by its unknown number and an interval. A pose, its side and a changed curve
 * belong to a particular look and never enter the shared plan.
 *
 * A miss opens only the things it may move in its interval. Where a holder or a declared
 * way decides an unknown, its readers can still follow the relation to its bearer.
 */
export interface IMovementPlan extends Pick<IAutoMovieResolvedReads, "roots"> {
  /** Owner of each root or coordinate, including bodies without joints. */
  readonly owners: Int32Array;
  /** Which unknowns and statements can move together. */
  readonly index: growOpenSet.IIndex;
  /** Entries before mass movement decides additional roots. */
  readonly placed: IAutoMovieStagingResult<readonly IPlacedUnknown[]>;
  /** All holding relations, in declaration order, including both sides of a handoff. */
  readonly holders: ReadonlyMap<number, readonly IMovementPlan.IHolder[]>;
  /** Whether the root is carried throughout a miss, without a free side at either end. */
  readonly carried: (
    unknown: number,
    interval: IAutoMovieMotionInterval,
  ) => boolean;
  /** The corrections a base of each body lets fade in or out. */
  readonly fades: ReadonlyMap<number, readonly IMovementPlan.IFade[]>;
}

export namespace IMovementPlan {
  /** The time for which a relation decides one root. */
  export interface IHolder {
    readonly relation: number;
    readonly interval: IAutoMovieMotionInterval;
  }

  /** Fading times of a declared base. */
  export interface IFade {
    readonly interval: IAutoMovieMotionInterval;
    readonly before: number;
    readonly after: number;
  }
}
