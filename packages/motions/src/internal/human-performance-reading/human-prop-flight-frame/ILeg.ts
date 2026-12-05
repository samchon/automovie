import type { IAutoMovieMotionHumanPropOutcome } from "@automovie/interface";

import type { IRested } from "./IRested";

/**
 * A leg of a flight after its first contact.
 */
export interface ILeg {
  /** Seconds since the launch it starts. */
  start: number;

  /** Seconds since the launch it ends. */
  end: number;

  /** The centre's state at seconds since the launch. */
  at: IAutoMovieMotionHumanPropOutcome.ILeg["at"];

  /** Where its contact leaves the prop; none for one no contact ends. */
  contact: IRested | undefined;
}
