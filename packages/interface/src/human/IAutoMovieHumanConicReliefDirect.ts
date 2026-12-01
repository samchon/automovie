import type { IAutoMovieLoftRelief } from "../construction/IAutoMovieLoftRelief";

/** A relief net given directly, with no reflected twin. */
export interface IAutoMovieHumanConicReliefDirect {
  type: "direct";
  net: IAutoMovieLoftRelief;
  twin?: never;
}
