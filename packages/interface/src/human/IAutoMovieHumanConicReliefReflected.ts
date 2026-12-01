import type { IAutoMovieHumanConicRelief } from "./IAutoMovieHumanConicRelief";

/** A relief net reflected from its twin's phase window and directions. */
export interface IAutoMovieHumanConicReliefReflected
  extends IAutoMovieHumanConicRelief.ITwin {
  /** Discriminator of a reflected net. */
  type: "reflected";

  /** Absent: a reflected net takes its net from its twin. */
  net?: never;

  /** Absent: a reflected net takes its heights from its twin. */
  heights?: never;
}
