import type { IAutoMovieStagingCouplingCoordinate } from "./IAutoMovieStagingCouplingCoordinate";
import type { IAutoMovieStagingCouplingDirection } from "./IAutoMovieStagingCouplingDirection";

/** What a tie of a staging may name. */
export type IAutoMovieStagingCouplingMember =
  | IAutoMovieStagingCouplingCoordinate
  | IAutoMovieStagingCouplingDirection;
