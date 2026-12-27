import type { IAutoMovieVector3 } from "@automovie/interface";

/** The path of a sweep, ready to be read at any share of its length. */
export interface ISweepSpine {
  /** Metres along the chords. */
  readonly length: number;

  /** Shares of the spine's own points, increasing from 0 to 1. */
  readonly points: readonly number[];

  /** Whether the path bends between its points. */
  readonly round: boolean;

  /** Write origin, first axis, second axis and normal of the section plane. */
  frame(u: number, out: Float64Array, at: number): void;

  /** Direction in which a mitred path goes on from the corner at `u`, and null anywhere else. */
  next(u: number): IAutoMovieVector3 | null;
}
