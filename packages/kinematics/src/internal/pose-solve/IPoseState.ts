import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { IPoseBox } from "./IPoseBox";
import type { IPoseEase } from "./IPoseEase";
import type { IPoseMiss } from "./IPoseMiss";
import type { IPoseRow } from "./IPoseRow";

/** One pose with everything that the solve reads of it. */
export interface IPoseState {
  /** All bodies. */
  readonly pose: IAutoMovieResolvedPose;

  /** The bodies as they were swept for the rows. */
  readonly scene: IMeasuringScene;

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

  /**
   * Bounded solid pairs proven slack and strictly non-nearest during pose search, in
   * `(statement, pair)` order within each declared rank, so `answerPose` still reports each as `met`.
   */
  readonly pruned?: readonly IPoseState.IPrunedPair[];
}
export namespace IPoseState {
  /** One bounded solid pair proven `met` and inactive without running narrowphase. */
  export interface IPrunedPair {
    /** Declared rank of the pair in the staging. */
    readonly rank: number;

    /** Statement number in the staging. */
    readonly statement: number;

    /** Pair number in `solids.pairs`. */
    readonly pair: number;
  }
}
