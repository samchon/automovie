import type { IAutoMovieMotionHumanSword } from "@automovie/interface";

/** A guard: where the hilt is held, which way the blade points and which way its true edge faces. */
export interface IBladeGuard {
  /** From the shoulder of the blade hand, in lengths of that arm. */
  readonly hilt: IAutoMovieMotionHumanSword.IParts;
  readonly point: IAutoMovieMotionHumanSword.IParts;
  readonly edge: IAutoMovieMotionHumanSword.IParts;
}
