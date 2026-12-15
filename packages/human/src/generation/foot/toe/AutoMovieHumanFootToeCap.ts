import type { IAutoMovieHumanFootToeBreadth } from "@automovie/interface";

import { humanFootToeCapOf } from "../../../internal/digit/foot-toe-cap/humanFootToeCapOf";

/**
 * Where a toe's tip starts to close: the length along the line at which the
 * section's equivalent radius, `sqrt(half breadth * depth / 2)`, reaches the
 * length left to the apex, so the dome that closes it leaves the shaft without
 * a step. The search is a bracketed root, not a stepped scan, so the answer
 * moves continuously with the inputs.
 */
export namespace AutoMovieHumanFootToeCap {
  /**
   * The cap's length along a toe's line, mm.
   *
   * @param breadth The toe's line and breadth.
   * @param index Which toe, 0 for the hallux.
   */
  export function of(
    breadth: IAutoMovieHumanFootToeBreadth.IBreadth,
    index: number,
  ): number {
    return humanFootToeCapOf(breadth, index);
  }
}
