import type { IAutoMovieVector3 } from "@automovie/interface";

/** The path of a sweep, ready to be read at any share of its length. */
export interface ISweepSpine {
  /** Metres along the chords. */
  readonly length: number;

  /** Shares of the spine's own points, increasing from 0 to 1. */
  readonly points: readonly number[];

  /** Whether the path bends between its points. */
  readonly round: boolean;

  /** Write the origin of the section plane. */
  point(u: number, out: Float64Array, at: number): void;

  /**
   * Write origin, first axis, second axis and normal of the section plane. A path
   * prepared for a fixed orientation has it at its start alone.
   */
  frame(u: number, out: Float64Array, at: number): void;

  /** Direction in which a mitred path goes on from the corner at `u`, and null anywhere else. */
  next(u: number): IAutoMovieVector3 | null;
}
