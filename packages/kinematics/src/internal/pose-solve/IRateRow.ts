import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";

/** One row over the rates of the unknowns: `least <= change * rates <= most`. */
export interface IRateRow {
  /** Change with each rate, radians or metres per second. */
  readonly change: Float64Array;

  /** At a corner the resolved rates determine which side of the law applies. */
  readonly turn?: (rates: Float64Array) => IRateRow;
  /** The coordinates that must not switch branches while adjoining spans are eased. */
  readonly pinned?: readonly number[];

  /** Least value. */
  readonly least: number;

  /** Greatest value. */
  readonly most: number;

  /** Weight among the rows of its rank. */
  readonly weight: number;

  /**
   * How far the way of its value leaves the line of `change`, in changes for a squared radian of
   * turn. 0 for a value that is its line.
   */
  readonly sharpness: number;

  /** Number of the statement that asks for a place, or -1 for anything else. */
  readonly statement: number;

  /** What stands behind both bounds, or `null` where nothing has a name. */
  readonly behind: readonly [least: IAutoMovieStagingOpponent | null, most: IAutoMovieStagingOpponent | null];

  /** The wanted speed that it is, or `null`. */
  readonly speed: IPoseProblem.ISpeed | null;
}
