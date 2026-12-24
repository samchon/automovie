import type { IAutoMovieStagedState } from "@automovie/interface";

import type { IFinished } from "./IFinished";
import type { IFoundTouch } from "./IFoundTouch";
import type { ITimed } from "./ITimed";

/** One movement at the end of a leg, from which the next one goes on. */
export interface IEndedLeg {
  /** Its times in that leg. */
  readonly timed: ITimed;

  /** The movement so far, played on behind the end of the leg as if nothing had been decided. */
  readonly finished: IFinished;

  /**
   * Ids of the bodies with work that was left out, because it begins behind the end of the leg. The
   * next leg has to do it.
   */
  readonly open: ReadonlySet<string>;

  /** Touches that no statement foresaw, in the numbers of its times. Some may lie behind the end of the leg. */
  readonly touches: readonly IFoundTouch[];

  /** Gives the state at the end, read from the left, or `null` where the movement cannot be written. */
  readonly state: () => IAutoMovieStagedState | null;
}
