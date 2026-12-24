import type { IAutoMovieResolvedPose } from "@automovie/interface";

/** The pose when half of the way to a target is done, for a way that is drawn to the straight line. */
export interface IStraightHalf {
  /** Number of the target in the list of all. */
  readonly target: number;

  /** Number of the statement whose approach asks for it, as the plans of the target name it. */
  readonly statement: number;

  /** The second at which half of the way is done. */
  readonly second: number;

  /** The pose there, with the additions of that second. */
  readonly pose: IAutoMovieResolvedPose;
}
