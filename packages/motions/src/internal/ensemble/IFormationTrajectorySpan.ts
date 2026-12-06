import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

/**
 * One span between two samples: where it starts, its length, its first sample,
 * the differences to its second, the turn between their headings when they
 * carry them, and the heading it keeps otherwise.
 */
export interface IFormationTrajectorySpan {
  start: number;
  length: number;
  a: IAutoMovieMotionHumanFormation.ISample;
  dx: number;
  dy: number;
  dz: number;
  turn: number | undefined;
  kept: number;
}
