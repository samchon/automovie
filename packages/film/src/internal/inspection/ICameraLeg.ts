import type { IAutoMovieVector3 } from "@automovie/interface";

/** A stretch of film time in which a camera rests or runs along its path without a jump. */
export interface ICameraLeg {
  /** First film second. */
  readonly start: number;
  /** Last film second. The pose there is the one the camera arrives with. */
  readonly end: number;
  /** Distance along the path where the camera rests, or null while it moves or has no place. */
  readonly rest: number | null;
  /** Place at a film second, or null without a camera. */
  readonly at: (second: number) => IAutoMovieVector3 | null;
  /** Metres of path between two film seconds, or null for a camera that rests. */
  readonly way: ((from: number, to: number) => number) | null;
  /**
   * Metres by which two places may lie farther apart than the way between them.
   * The path is measured by chords, and each place may stand off its chord.
   */
  readonly slack: number;
}
