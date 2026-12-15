import type { IAutoMovieLoftRelief } from "../../construction/assembly/IAutoMovieLoftRelief";

/** A direct relief net saved before the `type` tag. */
export interface IAutoMovieHumanConicReliefLegacyDirect extends IAutoMovieLoftRelief {
  /** Absent from a record saved before the tag. */
  type?: never;

  /** Absent: a direct net reflects no twin. */
  twin?: never;
}
