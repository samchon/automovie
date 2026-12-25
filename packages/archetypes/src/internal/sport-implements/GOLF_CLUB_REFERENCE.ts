import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { GOLF_CLUB_SHAFT } from "./GOLF_CLUB_SHAFT";

/**
 * What a golf club measures where its author says nothing.
 *
 * The iron's length is PING's G440 7-iron's, 37 in
 * (https://ping.com/clubs/irons/g440). The lofts are ordinary for a driver, a
 * mid iron and a putter, and they and the hosel are estimated.
 */
export const GOLF_CLUB_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeGolfClub.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeGolfClub.Shape, number>>>
  >
> = {
  driver: { ...GOLF_CLUB_SHAFT, loft: 10.5, hoselLength: 0.02 },
  iron: {
    ...GOLF_CLUB_SHAFT,
    loft: 30,
    hoselLength: 0.05,
    length: 37 * AutoMovieArchetypeUnits.INCH,
  },
  putter: { ...GOLF_CLUB_SHAFT, loft: 3, hoselLength: 0.03 },
};
