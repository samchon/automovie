import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkKey,
} from "@automovie/interface";

import { humanTrunkColumnCreate } from "../../../internal/trunk/trunk-column/humanTrunkColumnCreate";

/**
 * The trunk's column: the section at any height between its landmark keys.
 *
 * Every channel runs between the keys by the natural spline through them
 * (C2 along the height), except the half width, which runs by a monotone
 * cubic (Fritsch and Carlson 1980) so no row between two keys narrows or
 * widens past them: each tape's extreme then stays at its site, the natural
 * waist being the least girth because no row between its neighbours is
 * narrower. The inguinal fold and the gluteal cleft are added at the crotch.
 */
export namespace AutoMovieHumanTrunkColumn {
  /**
   * The column through its keys.
   *
   * @param keys Landmark stations by strictly rising height.
   * @param crotch Height of the crotch ring, mm.
   * @param soft The inguinal fold's softness, mm.
   * @returns The column.
   */
  export function create(
    keys: IAutoMovieHumanTrunkKey[],
    crotch: number,
    soft: number,
  ): IAutoMovieHumanTrunkColumn.IColumn {
    return humanTrunkColumnCreate(keys, crotch, soft);
  }
}
