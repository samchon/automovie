import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { divideTotal } from "../internal/rig-asking/divideTotal";

/** Answer what follows from a rig alone, without a motion. */
export namespace AutoMovieKinematicsRigAsking {
  /** A total that several coordinates of one rig share. */
  export interface ITotal {
    /** The rig. */
    readonly rig: IAutoMovieResolvedRig;

    /** The coordinates, with their stated parts. */
    readonly use: Pick<IAutoMovieResolvedCoordinateUse, "coordinates" | "shares">;

    /** The sum of their values, in their unit. */
    readonly total: number;
  }

  /**
   * Divide a total among the coordinates that share it, in their order.
   *
   * Stated parts divide it. Without them the parts are those with the least sum of the
   * comfort that the rig states, within the ranges, and equal where none states any. The
   * parts always sum to the total, so one that the ranges cannot take goes beyond them.
   */
  export function divide({ rig, use, total }: ITotal): readonly number[] {
    return divideTotal(rig, use, total);
  }
}
