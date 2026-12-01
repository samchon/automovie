import type { IAutoMovieHumanConicRelief } from "./IAutoMovieHumanConicRelief";

/** A reflected relief net saved before the `type` tag. */
export interface IAutoMovieHumanConicReliefLegacyReflected
  extends IAutoMovieHumanConicRelief.ITwin {
  /** Absent from a record saved before the tag. */
  type?: never;
  heights?: never;
}
