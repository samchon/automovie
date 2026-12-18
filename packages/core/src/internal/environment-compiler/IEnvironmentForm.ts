import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentContribution,
} from "@automovie/interface";

import type { IEnvironmentPlacement } from "./IEnvironmentPlacement";

/**
 * What an entry publishes, in world coordinates and under its own names. Its
 * anchors are results of their own.
 */
export interface IEnvironmentForm extends Omit<
  IAutoMovieEnvironmentContribution,
  "anchors"
> {
  /** Models that stand in the world, whose ids the compiler gives. */
  readonly placements?: readonly IEnvironmentPlacement[];

  /** The path that the entry's cars run on. */
  readonly track?: IAutoMovieCompiledEnvironment.ITrack;
}
