import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";

/** One stretch of a way without a rest, with every duration that it can have. */
export interface ITimingRun {
  /** Least seconds. */
  readonly least: number;

  /** Greatest seconds, or `null` when nothing bounds them. */
  readonly most: number | null;

  /** The limit that forbids less time, or `null` when none does. */
  readonly tight: Pick<ITimingReach, "track" | "by"> | null;

  /** The timing for one duration between both. */
  readonly draw: (duration: number) => IAutoMovieStagingResult<ITimingPieces>;

  /** The refusal of a duration above the greatest one. */
  readonly refuse: (duration: number) => IAutoMovieStagingResult<never>;
}
