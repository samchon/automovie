import type { IAutoMovieLoftRelief } from "../../construction/assembly/IAutoMovieLoftRelief";

/** A relief net given directly rather than reflected. */
export interface IAutoMovieHumanConicReliefDirect {
  /** Discriminator of a directly given net. */
  type: "direct";

  /** The relief net with its own phase window and directions. */
  net: IAutoMovieLoftRelief;

  /** Absent: a direct net reflects no twin. */
  twin?: never;
}
