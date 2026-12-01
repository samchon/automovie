import type { IAutoMovieHumanConicRelief } from "./IAutoMovieHumanConicRelief";

/** A reflected relief net saved before the `type` tag. */
export interface IAutoMovieHumanConicReliefLegacyReflected
  extends IAutoMovieHumanConicRelief.ITwin {
  /** Absent from a record saved before the tag. */
  type?: never;

  /** Absent: a reflected net takes its heights from its twin. */
  heights?: never;
}
