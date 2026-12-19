import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/**
 * The launch's thwarts: five, 28 in apart and 7 in below the gunwale, the
 * Peake boat's (USNI Proceedings, June 1890).
 */
export const BOAT_RECIPE_LAUNCH: Readonly<AutoMovieArchetypeBoat.ILaunch> = {
  thwarts: 5,
  room: 28 * AutoMovieArchetypeUnits.INCH,
  below: 7 * AutoMovieArchetypeUnits.INCH,
};
