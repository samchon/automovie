import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { ILooseRun } from "./ILooseRun";
import type { IPasses } from "./IPasses";
import type { IPlayed } from "./IPlayed";
import type { ITimed } from "./ITimed";

/** The movement of a whole staging, joined out of its legs. */
export interface IPlayedLegs {
  /** The times of the last leg. They hold the second of everything that has passed too. */
  readonly timed: ITimed;

  /** The whole movement. `checked` is that of the last leg, but for what could not be tested. */
  readonly played: IPlayed;

  /** Everything that moved by itself, in order of time for each request. */
  readonly loose: readonly ILooseRun[];

  /** The movement as it was written. */
  readonly motion: IAutoMovieStagedMotion;

  /** What was told of it, at its places in the declaration. */
  readonly findings: readonly IPasses.IFinding[];
}
