import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";

/** One reading of a staging, with what was decided so far. */
export interface ILegRead {
  /** The staging in numbers. Events that have not come and choices that are open stand in it. */
  readonly staging: IAutoMovieResolvedStaging;

  /** What each of its statements depends on. */
  readonly reads: IAutoMovieResolvedReads;

  /** What is read of its movement, in the numbers of this staging. Absent, everything is. */
  readonly demand?: AutoMovieKinematicsMotionDemand.IDemand;
}
