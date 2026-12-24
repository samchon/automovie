import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IPoseBox } from "./IPoseBox";
import type { IPoseEase } from "./IPoseEase";
import type { IPoseMiss } from "./IPoseMiss";
import type { IPoseRow } from "./IPoseRow";

/** One pose with everything that the solve reads of it. */
export interface IPoseState {
  /** All bodies. */
  readonly pose: IAutoMovieResolvedPose;

  /** The rows of each rank of the problem. */
  readonly rows: readonly (readonly IPoseRow[])[];

  /** What each rank misses. */
  readonly misses: readonly IPoseMiss[];

  /** Departure of each unknown from `near`, radians and metres. */
  readonly departure: Float64Array;

  /** The last rank there. */
  readonly ease: IPoseEase;

  /** The room of each unknown. */
  readonly box: IPoseBox;

  /** What cannot be read on this pose and has no row. */
  readonly findings: readonly StagedFinding[];
}
