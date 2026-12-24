import type { AutoMovieStagingRank } from "@automovie/interface";

/** A value of one unknown that is wanted, and how much. */
export interface IMassWishRow {
  readonly unknown: number;
  readonly value: number;

  /** Its rank, or `null` for one that every rank outweighs. */
  readonly rank: AutoMovieStagingRank | null;

  /** Its weight among equals. */
  readonly weight: number;
}
