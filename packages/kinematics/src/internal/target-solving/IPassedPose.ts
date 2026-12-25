import type { IAutoMovieResolvedPose } from "@automovie/interface";

/** A pose that the way to a target passes, because its approach asks for a straighter way in space. */
export interface IPassedPose {
  /** Number of the target in the list of all. */
  readonly target: number;

  /** Number of the statement whose approach asks for it, as the plans of the target name it. */
  readonly statement: number;

  /** The second at which it is passed. */
  readonly second: number;

  /** The pose there, with the additions of that second. */
  readonly pose: IAutoMovieResolvedPose;
}
