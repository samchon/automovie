import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IPosedRig } from "./IPosedRig";

/** An admitted rig with the links that were left out of it, and what places these in a pose of the rest. */
export interface IWholeRig {
  /** The rig with all links. Every number of the admitted one means the same in it. */
  readonly rig: IAutoMovieResolvedRig;

  /** Numbers of the coordinates that stayed and lead one that was left out, rising. */
  readonly leaders: readonly number[];

  /**
   * Give the value of every coordinate. Those that were left out are read from their leaders,
   * whatever stands at their numbers.
   *
   * @param values One value for each coordinate that stayed, at least.
   * @param out Optional scratch buffer of length `rig.coordinates.length` to write in place.
   */
  readonly values: (values: Float64Array, out?: Float64Array) => Float64Array;

  /**
   * Give the rate of every coordinate, likewise.
   *
   * @param values The value of every coordinate.
   * @param out Optional scratch buffer of length `rig.coordinates.length` to write in place.
   */
  readonly rates: (
    values: Float64Array,
    rates: Float64Array,
    out?: Float64Array,
  ) => Float64Array;

  /**
   * Give the pose of the whole rig from that of the links that stayed. Each other link stands
   * behind its carrier, wherever this one was put. A pose of the whole rig is returned as it is.
   *
   * @param out Optional reusable scratch pose buffers sized for the whole rig.
   */
  readonly read: (posed: IPosedRig, out?: IPosedRig) => IPosedRig;
}
