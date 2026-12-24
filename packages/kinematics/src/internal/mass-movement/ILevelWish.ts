import type { AutoMovieStagingRank } from "@automovie/interface";

/** A place that is wanted at one second, in level axes. */
export interface ILevelWish {
  readonly second: number;

  /** Metres, `null` in a direction that is free. */
  readonly place: Readonly<Record<"x" | "y" | "z", number | null>>;

  /** Its rank, or `null` for one that every rank outweighs. */
  readonly rank: AutoMovieStagingRank | null;

  /** Its weight among equals. */
  readonly weight: number;
}
