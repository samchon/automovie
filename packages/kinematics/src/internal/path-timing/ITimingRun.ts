import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";

/** One stretch of a way without a rest, with a course for every duration. */
export interface ITimingRun {
  /** Least seconds of a course that was found. It keeps all limits, unless an error beside the run says that none does. */
  readonly least: number;

  /** Seconds below which no course keeps them. Between them and `least` nothing is known. */
  readonly proven: number;

  /** Seconds that it takes when none are stated, 0 when nothing gives any. */
  readonly free: number;

  /** Greatest seconds, or `null` when nothing bounds them. */
  readonly most: number | null;

  /** Whether every longer course is that of the least seconds, played slower. Absent, it is not. */
  readonly scales?: boolean;

  /** The limit that forbids less time, or `null` when none does. */
  readonly tight: Pick<ITimingReach, "track" | "by"> | null;

  /**
   * The timing for any duration above 0. Outside of the least and the greatest one it exceeds
   * a limit, and the caller has told that. An error tells of one between them.
   */
  readonly draw: (
    duration: number,
  ) => IAutoMovieStagingResult<ITimingPieces, ITimingPieces | null>;

  /** The refusal of a duration above the greatest one. */
  readonly refuse: (duration: number) => IAutoMovieStagingResult<never>;
}
