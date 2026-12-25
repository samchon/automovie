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
   * Collect the driving joints that move `first` and `second` against each other,
   * in the exact order of `relationStates`.
   */
  collectDrivers(
    first: IRelationThing,
    second: IRelationThing | null,
  ): readonly IRelationKinematics.IDriver[];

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
  /** One independent driving joint with per-axis end lists and inner poses (O(axes) storage). */
  export interface IDriver {
    readonly id: string;
    /** Ordered distinct end values per axis (`[0, ...range]`), never expanded into `3^axes`. */
    readonly axisEnds: readonly (readonly number[])[];
    /** All-zero rest row of length `axisEnds.length`. */
    readonly zeroRow: readonly number[];
    /** Per-axis `[lo, hi]` interval covering `axisEnds`. */
    readonly endIntervals: readonly (readonly [number, number])[];
    /** Per-axis `[lo, hi]` interval covering both `axisEnds` and `innerRows`. */
    readonly fullIntervals: readonly (readonly [number, number])[];
    /** Single-axis interior sample rows (all other axes at `0`), in `relationStates` order. */
    readonly innerRows: readonly (readonly number[])[];
    /** True when every generated end and inner coordinate is finite and within declared range. */
    readonly finiteSamples: boolean;
  }
}
