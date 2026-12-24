import type {
  AutoMovieStagingRank,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A place that is wanted at one second, in level axes. */
export interface ILevelWish {
  readonly second: number;

  /** Height, metres, or `null` where the wish alone does not tell it. */
  readonly height: number | null;

  /**
   * What is wanted beside the height, at right angles to each other. Where `height` is told
   * they are level. Otherwise any of them may lean.
   */
  readonly lines: readonly ILevelWish.ILine[];

  /**
   * Height that leads the mass towards lines that lean, metres. It is no wish of its own, so
   * the lines count wherever the mass then is. `null` where nothing leads it.
   */
  readonly lead: number | null;

  /** Its rank, or `null` for one that every rank outweighs. */
  readonly rank: AutoMovieStagingRank | null;

  /** Its weight among equals. */
  readonly weight: number;
}
export namespace ILevelWish {
  /** A unit direction and the place that is wanted along it, metres. */
  export interface ILine extends IAutoMovieVector3 {
    readonly value: number;
  }
}
