import type { IAutoMovieMotionHumanSword } from "@automovie/interface";

/** A cut: where it comes from across the target, a unit direction, and the hilt before it. */
export interface ICutLine {
  readonly out: number;
  readonly up: number;

  /** The hilt at the windup, from the shoulder of the blade hand in lengths of that arm. */
  readonly hilt: IAutoMovieMotionHumanSword.IParts;
}
