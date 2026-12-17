import type { IHumanPathParameterizationTimed } from "./IHumanPathParameterizationTimed";

/** The lengths a fixed path can take, and its pace at each. */
export interface IHumanPathPace {
  /** The path's least seconds. */
  least: number;

  /** The path's greatest seconds, or null when it may stand still. */
  greatest: number | null;

  /**
   * The path's time map at a length in seconds, within a tolerance in seconds,
   * or undefined when the path cannot take that length.
   */
  time(
    seconds: number,
    tolerance: number,
  ): IHumanPathParameterizationTimed | undefined;
}
