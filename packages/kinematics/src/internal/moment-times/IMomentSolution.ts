import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { IGivenBound } from "./IGivenBound";
import type { IMomentRow } from "./IMomentRow";

/** The seconds of one plan. */
export interface IMomentSolution {
  /** The second of each moment. Not a number for one that does not come. */
  readonly seconds: Float64Array;

  /** The durations that ask for something in this plan. */
  readonly rows: readonly IMomentRow[];

  /** Numbers of durations that would bring a moment before one that already came. */
  readonly late: ReadonlySet<number>;

  /** Seconds that curves gave, by the number of the duration. */
  readonly wishes: ReadonlyMap<number, number>;

  /** Bounds that are left out, because others exclude them. */
  readonly given: readonly IGivenBound[];

  /** What else is not as it was asked. */
  readonly told: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
}
