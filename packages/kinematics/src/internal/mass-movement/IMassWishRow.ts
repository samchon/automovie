import type { AutoMovieStagingRank } from "@automovie/interface";

/** A sum of unknowns that is wanted, and how much. */
export interface IMassWishRow {
  readonly on: readonly (readonly [unknown: number, factor: number])[];
  readonly value: number;

  /** Distance from the value that counts as none, in its unit. */
  readonly slack: number;

  /** Size by which it is divided, in the unit of the sum. */
  readonly unit: number;

  /** Its rank, or `null` for one that every rank outweighs. */
  readonly rank: AutoMovieStagingRank | null;

  /** Its weight among equals. */
  readonly weight: number;
}
