import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IMassState } from "./IMassState";

/** Reads some bodies and their common mass at a second, as seen from one side. */
export type IMassReader = (second: number, side: AutoMovieCompilerSide) => IAutoMovieStagingResult<{
  readonly pose: IAutoMovieResolvedPose;

  /** What the sweep of each body gave, in the order of the pose. */
  readonly masses: readonly AutoMovieKinematicsTreeSweep.IInertia[];

  readonly mass: IMassState;
}>;
