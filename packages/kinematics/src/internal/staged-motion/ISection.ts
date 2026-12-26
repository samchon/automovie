import type { IAutoMovieStagedParted } from "@automovie/interface";

/** What holds during a part of the time in which no placement, order, opening or relation changes. */
export interface ISection {
  /** Numbers of the computed bodies, a holder before what it holds. */
  readonly order: Int32Array;

  /** Number of the placement of each body of the motion, -1 for one that does not exist. */
  readonly placements: Int32Array;

  /** Numbers of the relations that hold. */
  readonly relations: Int32Array;

  /** Parted links during this section for each body (empty when none or absent). */
  readonly parted: readonly (readonly IAutoMovieStagedParted[])[];

  /** Precomputed parted link indices during this section for each body. */
  readonly partedLinks: readonly (readonly number[])[];

  /** Precomputed opened coupling indices active during this section for each body. */
  readonly opened: readonly (readonly number[])[];
}
