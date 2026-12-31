import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPairBreach } from "./IPairBreach";

/** What is proven of one pair over a time. */
export interface IProvenPair {
  readonly pair: IAskedPair;

  /** Proven least distance over the whole time, metres. Negative infinity where a part is open. */
  readonly least: number;

  /** The times in which it was read nearer than its gap less the slack, rising. */
  readonly breaches: readonly IPairBreach[];

  /** The parts of the time of which nothing is known, rising. */
  readonly open: readonly IOpen[];

  /** Typed findings emitted for this pair during proof or knot refinement. */
  readonly findings?: readonly StagedFinding[];
}

/** A part of the time of which nothing is known. */
interface IOpen {
  readonly interval: IAutoMovieMotionInterval;

  /** Why, as a sentence. */
  readonly missing: string;
}
