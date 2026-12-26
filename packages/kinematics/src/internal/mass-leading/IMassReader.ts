import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMassState } from "./IMassState";

/** Reads some bodies and their common mass at a second, as seen from one side. */
export type IMassReader = (second: number, side: AutoMovieCompilerSide) => IAutoMovieStagingResult<{
  readonly pose: IAutoMovieResolvedPose;
  readonly mass: IMassState;
}>;
