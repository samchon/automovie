import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";

/** One row over the rates of the unknowns: `least <= change * rates <= most`. */
export interface IRateRow {
  /** Change with each rate, radians or metres per second. */
  readonly change: Float64Array;

  /** Least value. */
  readonly least: number;

  /** Greatest value. */
  readonly most: number;

  /** Weight among the rows of its rank. */
  readonly weight: number;

  /** What stands behind both bounds, or `null` where nothing has a name. */
  readonly behind: readonly [least: IAutoMovieStagingOpponent | null, most: IAutoMovieStagingOpponent | null];

  /** The wanted speed that it is, or `null`. */
  readonly speed: IPoseProblem.ISpeed | null;
}
