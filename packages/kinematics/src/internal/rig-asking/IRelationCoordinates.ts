import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ICoordinateRule } from "./ICoordinateRule";

/** The coordinates that move two parts against each other, with all that ties them. */
export interface IRelationCoordinates {
  /** All of them, rising. */
  readonly counted: readonly number[];
  /** Those of them that follow from no other one, rising. */
  readonly free: readonly number[];
  /** The others, each behind those that it follows. */
  readonly rules: readonly ICoordinateRule[];
  /** Sums that only bound them. */
  readonly sums: readonly IAutoMovieResolvedRig.ISum[];
  /** Loops that they close, with their numbers among the couplings. */
  readonly loops: readonly { readonly index: number; readonly loop: IAutoMovieResolvedRig.ILoop }[];
  /**
   * A condition of the rig that is not tested, so that a pose that seems to fail may be
   * none that the rig can take. `null` when every condition is tested.
   */
  readonly untold: string | null;
}
