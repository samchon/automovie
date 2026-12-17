import type { IAutoMovieHumanLegGirth } from "@automovie/interface";

import { HUMAN_LEG_GIRTH_THIGH } from "../../../internal/leg/leg-girth/HUMAN_LEG_GIRTH_THIGH";
import { humanLegGirthRatioAt } from "../../../internal/leg/leg-girth/humanLegGirthRatioAt";

/** The thigh's girth between its tapes, as a share of the thigh tape. */
export namespace AutoMovieHumanLegGirth {
  /**
   * Thigh rows, `[share of the thigh, girth over the thigh tape]`. The row 1 is
   * the knee centre and is left to the knee knot. The rows still await a
   * published source.
   */
  export const THIGH = HUMAN_LEG_GIRTH_THIGH;

  /**
   * A table's ratio at a share: linear between its two rows either side, held
   * at the end rows past them.
   *
   * @param table Rows `[share, ratio]` by increasing share.
   * @param share The share read.
   */
  export function ratioAt(
    table: IAutoMovieHumanLegGirth.RatioAtTable,
    share: number,
  ): number {
    return humanLegGirthRatioAt(table, share);
  }
}
