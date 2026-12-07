import type {
  IAutoMovieHumanLegProfile,
  IAutoMovieHumanLegStations,
} from "@automovie/interface";

import { humanLegStationsHeightAt } from "../leg-stations/humanLegStationsHeightAt";
import { humanLegProfileJoined } from "./humanLegProfileJoined";

/**
 * The span a ring's difference from the table is carried over: from the ring
 * to the first table row kept beside it.
 *
 * @param rows The table's rows.
 * @param bones The joints' heights.
 * @param at Station of the ring, mm.
 * @param side `bottom` for a ring under the rows, `top` for one above.
 * @returns Distance from the ring to its nearest kept row, mm.
 */
export function humanLegProfileReach(
  rows: readonly IAutoMovieHumanLegProfile.IRow[],
  bones: IAutoMovieHumanLegStations.IBones,
  at: number,
  side: "bottom" | "top",
): number {
  const sorted: IAutoMovieHumanLegProfile.IKnot[] = rows
    .map(
      (
        r: IAutoMovieHumanLegProfile.IRow,
      ): IAutoMovieHumanLegProfile.IKnot => ({
        at: humanLegStationsHeightAt(bones, r.segment, r.share),
        value: 0,
      }),
    )
    .sort(
      (
        a: IAutoMovieHumanLegProfile.IKnot,
        b: IAutoMovieHumanLegProfile.IKnot,
      ): number => a.at - b.at,
    );
  const ring: IAutoMovieHumanLegProfile.IKnot = { at, value: 0 };
  const placed: IAutoMovieHumanLegProfile.IKnot[] =
    side === "bottom"
      ? humanLegProfileJoined(sorted, ring, undefined)
      : humanLegProfileJoined(sorted, undefined, ring);
  return side === "bottom"
    ? placed[1]!.at - at
    : at - placed[placed.length - 2]!.at;
}
