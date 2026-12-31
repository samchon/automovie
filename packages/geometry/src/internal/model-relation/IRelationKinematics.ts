import type {
  IAutoMovieModelReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILinePose } from "../model-lines/ILinePose";
import type { IRelationThing } from "./IRelationThing";

/**
 * Prepared kinematics, certified swept-motion bounds and call-scoped pose cache
 * for checking all relations of one model build.
 */
export interface IRelationKinematics {
  /** Verify the rest state once and return it. Throws if rest violates joint stops or laws. */
  ensureRest(): IAutoMovieModelReader.IState;

  /** Evaluate the posed model for a driver state, reusing rest and cached single-driver poses. */
  poseOf(at: IAutoMovieModelReader.IState): ILinePose;

  /**
   * The coordinates of a driver state as a pose states them: a pushed follower that stands
   * beside its leader gets its place, together with every leader that such a pose has to name.
   */
  stateOf(at: IAutoMovieModelReader.IState): IAutoMovieModelReader.IState;

  /**
   * Collect the driving joints that move `first` and `second` against each other,
   * in the exact order of `relationStates`. Behind them comes one coordinate for each pushed
   * follower among their leaders that may stand beside the place where it is touched.
   */
  collectDrivers(
    first: IRelationThing,
    second: IRelationThing | null,
  ): readonly IRelationKinematics.IDriver[];

  /**
   * Collect why places of the two things exist that the drivers do not reach. No pose states
   * how far a follower that goes one way has run ahead. A pushed one can have no last place, or
   * a leader that no pose may name. A channel without a range that leads by a ratio has no last
   * place either.
   */
  collectUnread(
    first: IRelationThing,
    second: IRelationThing | null,
  ): readonly IRelationKinematics.IUnread[];

  /**
   * Whether `modelState` is guaranteed not to throw for any combination of
   * `drivers`'s end/inner values once `ensureRest()` has succeeded.
   */
  canPrune(drivers: readonly IRelationKinematics.IDriver[]): boolean;

  /**
   * Return the subset of `drivers` whose motion can actually alter the point
   * geometry of `first` or `second`. A driver whose every axis rotates points
   * that lie identically on its axis (such as concentric spheres on the same
   * pivot) is provably invariant and collapses to rest.
   */
  filterActiveDrivers(
    first: IRelationThing,
    second: IRelationThing | null,
    drivers: readonly IRelationKinematics.IDriver[],
  ): readonly IRelationKinematics.IDriver[];

  /**
   * Fast O(1) certified lower bound on the Euclidean separation between `first`
   * and `second` across the full travel of every joint carrying either thing,
   * using cached per-thing swept AABBs. Returns `-Infinity` when boxes overlap
   * or cannot be certified unconditionally.
   */
  fullSweptApart(first: IRelationThing, second: IRelationThing): number;

  /**
   * Certified lower bound on the Euclidean separation between `first` and
   * `second` over every pose whose driver coordinates match `assigned` (with
   * unassigned drivers or unassigned axes of a driver using their end/inner
   * intervals). Returns a strictly positive lower bound when provably disjoint,
   * or `-Infinity` when envelopes overlap or cannot be certified.
   */
  apartLowerBound(
    first: IRelationThing,
    second: IRelationThing,
    drivers: readonly IRelationKinematics.IDriver[],
    assigned: ReadonlyMap<string, readonly number[]>,
    includeInner: boolean,
  ): number;

  /**
   * Certified lower bound on the minimum `y - radius` height of `thing` over
   * every pose in the current branch. Returns `-Infinity` when unbounded.
   */
  aboveLowerBound(
    thing: IRelationThing,
    drivers: readonly IRelationKinematics.IDriver[],
    assigned: ReadonlyMap<string, readonly number[]>,
    includeInner: boolean,
  ): number;

  /**
   * Certified lower bound on the minimum `dot(unitNormal, point) - radius - offset`
   * clearance of `thing` over every pose in the current branch. Returns `-Infinity`
   * when unbounded.
   */
  planeLowerBound(
    thing: IRelationThing,
    normal: IAutoMovieVector3,
    offset: number,
    drivers: readonly IRelationKinematics.IDriver[],
    assigned: ReadonlyMap<string, readonly number[]>,
    includeInner: boolean,
  ): number;
}

export namespace IRelationKinematics {
  /** Places that no driver reaches. */
  export type IUnread =
    | {
        readonly type: "ahead";
        /** The follower that may run ahead. */
        readonly id: string;
        readonly leader: string;
        /** Whether a pose can state such a place by naming both. */
        readonly stated: boolean;
      }
    | {
        readonly type: "unranged";
        /** The channel without a range. */
        readonly id: string;
      };

  /** One independent driving joint or channel with per-axis end lists and inner poses (O(axes) storage). */
  export interface IDriver {
    readonly id: string;
    /**
     * The coordinate is not a place but the share of the way that a pushed follower stands ahead,
     * from 0 to 1, or behind, down to -1. `stateOf` gives the place.
     */
    readonly beside?: true;
    /** Ordered distinct end values per axis (`[rest, ...range]`), never expanded into `3^axes`. */
    readonly axisEnds: readonly (readonly number[])[];
    /** The rest of each axis: zero for a joint, and the stated one for a channel. */
    readonly restRow: readonly number[];
    /** Per-axis `[lo, hi]` interval covering `axisEnds`. */
    readonly endIntervals: readonly (readonly [number, number])[];
    /** Per-axis `[lo, hi]` interval covering both `axisEnds` and `innerRows`. */
    readonly fullIntervals: readonly (readonly [number, number])[];
    /** Single-axis interior sample rows (all other axes at rest), in `relationStates` order. */
    readonly innerRows: readonly (readonly number[])[];
    /** True when every generated end and inner coordinate is finite and within declared range. */
    readonly finiteSamples: boolean;
  }
}
