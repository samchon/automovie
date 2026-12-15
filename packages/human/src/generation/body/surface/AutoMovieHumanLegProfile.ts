import type {
  IAutoMovieHumanLegProfile,
  IAutoMovieHumanLegStations,
} from "@automovie/interface";

import { humanLegProfileChannel } from "../../../internal/leg/leg-profile/humanLegProfileChannel";
import { humanLegProfileJoined } from "../../../internal/leg/leg-profile/humanLegProfileJoined";
import { humanLegProfileReach } from "../../../internal/leg/leg-profile/humanLegProfileReach";

/**
 * A landmark table carried along the leg: rows at landmark stations (shares of
 * the thigh or the shank), and a channel of them read at any station as the
 * natural cubic spline (C2) through the rows, held at the end rows' values past
 * them.
 *
 * A neighbour's ring is a row too: the foot's ankle ring at the leg's first
 * station and the trunk's crotch ring at its last, each read off the ring at
 * its own station (an {@link IEnd}). A ring is the leg's own surface there, so
 * the table rows past it are dropped, and so is a row nearer to it than half
 * the pitch to that row's other neighbour: two rows that close cannot both be
 * met by one C2 curve without a wave between them, and the ring is the one that
 * binds. Every guide, sector and the girth law read the rings this way, so the
 * leg leaves each ring with the ring's own shape and the spans to the first
 * landmark rows carry the difference.
 *
 * Every guide's profile and every sector's fullness is one such channel, so a
 * piece file holds only its rows and what they mean; this module holds the one
 * rule that carries them.
 */
export namespace AutoMovieHumanLegProfile {
  /**
   * Knots with the end rings put in: knots on or past a ring dropped, a knot
   * nearer to a ring than half its pitch to its other neighbour dropped, the
   * ring added.
   *
   * @param knots The table's knots, increasing in station.
   * @param bottom The ring under the knots, or undefined.
   * @param top The ring above the knots, or undefined.
   * @returns Strictly increasing knots.
   */
  export function joined(
    knots: readonly IAutoMovieHumanLegProfile.IKnot[],
    bottom: IAutoMovieHumanLegProfile.IKnot | undefined,
    top: IAutoMovieHumanLegProfile.IKnot | undefined,
  ): IAutoMovieHumanLegProfile.IKnot[] {
    return humanLegProfileJoined(knots, bottom, top);
  }

  /**
   * One channel of a table as a function of the station.
   *
   * @param rows The table's rows; a thigh row and a shank row may be mixed.
   * @param bones The joints' heights, which place the rows.
   * @param k Index of the channel in each row's values.
   * @param ends The rings the table ends on.
   * @returns The natural spline through the rows by station, held past the end
   *   rows.
   * @throws {Error} When two rows stand at one height or a row lacks the
   *   channel.
   */
  export function channel(
    rows: readonly IAutoMovieHumanLegProfile.IRow[],
    bones: IAutoMovieHumanLegStations.IBones,
    k: number,
    ends: IAutoMovieHumanLegProfile.IEnds | undefined = undefined,
  ): IAutoMovieHumanLegProfile.Channel {
    return humanLegProfileChannel(rows, bones, k, ends);
  }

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
  export function reach(
    rows: readonly IAutoMovieHumanLegProfile.IRow[],
    bones: IAutoMovieHumanLegStations.IBones,
    at: number,
    side: "bottom" | "top",
  ): number {
    return humanLegProfileReach(rows, bones, at, side);
  }
}
