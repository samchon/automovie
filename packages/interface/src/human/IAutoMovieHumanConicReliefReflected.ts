import type { IAutoMovieHumanConicRelief } from "./IAutoMovieHumanConicRelief";

/**
 * A reflection of an earlier net, with its own phase window and direction of
 * height.
 */
export interface IAutoMovieHumanConicReliefReflected
  extends IAutoMovieHumanConicRelief.ITwin {
  /** Discriminator of a reflected net. */
  type: "reflected";

  /** Absent: a reflected net takes its net from its twin. */
  net?: never;

  /** Absent: a reflected net takes its heights from its twin. */
  heights?: never;
}
