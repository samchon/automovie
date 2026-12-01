import type { IAutoMovieHumanConicRelief } from "./IAutoMovieHumanConicRelief";

/** A relief net reflected from its twin's phase window and directions. */
export interface IAutoMovieHumanConicReliefReflected
  extends IAutoMovieHumanConicRelief.ITwin {
  type: "reflected";
  net?: never;
  heights?: never;
}
