import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";

/** A shaft square to the sole, and the socket that takes it. */
const SHARED = { lie: 90, hoselDiameter: 0.0155 } as const;

/**
 * What a golf club measures where its author says nothing.
 *
 * The iron's length is PING's G440 7-iron's, 37 in
 * (https://ping.com/clubs/irons/g440). The lofts are ordinary for a driver, a
 * mid iron and a putter, and they and the hosel are authored. Without a stated
 * lie the shaft is square to the sole, so that the club can be stood up.
 */
export const GOLF_CLUB_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeGolfClub.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeGolfClub.Shape, number>>>
  >
> = {
  driver: { ...SHARED, loft: 10.5, hoselLength: 0.02 },
  iron: {
    ...SHARED,
    loft: 30,
    hoselLength: 0.05,
    length: 37 * AutoMovieArchetypeUnits.INCH,
  },
  putter: { ...SHARED, loft: 3, hoselLength: 0.03 },
};
