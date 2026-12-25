import type { IAutoMovieModelReader } from "@automovie/interface";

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
   * Fast O(1) certified lower bound on the Euclidean separation between `first`
   * and `second` across the full travel of every joint carrying either thing,
   * using cached per-thing swept AABBs. Returns `-Infinity` when boxes overlap
   * or cannot be certified unconditionally.
   */
  fullSweptApart(first: IRelationThing, second: IRelationThing): number;

  /**
   * Certified lower bound on the Euclidean separation between `first` and
   * `second` over every pose whose driver coordinates lie in `intervals`
   * (with unassigned drivers in `drivers` at `null` -> full end/inner bounds).
   * Returns a strictly positive lower bound when provably disjoint, or
   * `-Infinity` when envelopes overlap or cannot be certified.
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
}

export namespace IRelationKinematics {
  /** One independent driving joint with its precomputed end rows and inner poses. */
  export interface IDriver {
    readonly id: string;
    /** Lexicographic Cartesian combinations of each axis's rest and range ends. */
    readonly rows: readonly (readonly number[])[];
    /** Per-axis `[lo, hi]` interval covering `rows`. */
    readonly endIntervals: readonly (readonly [number, number])[];
    /** Per-axis `[lo, hi]` interval covering both `rows` and `inner`. */
    readonly fullIntervals: readonly (readonly [number, number])[];
    /** Single-axis interior sample rows (all other axes at `0`), in `relationStates` order. */
    readonly innerRows: readonly (readonly number[])[];
  }
}
