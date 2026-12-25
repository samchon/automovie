import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/**
 * Estimated places in a rowboat, metres.
 *
 * They are the forward thwart's distance ahead of the rowing thwart, taken as
 * the 32 in a single-banked Navy boat's thwarts stand apart (USNI Proceedings,
 * June 1890), and the stern seat's front edge ahead of the transom.
 */
export const BOAT_RECIPE_ROWBOAT: Readonly<AutoMovieArchetypeBoat.IRowboat> = {
  forward: 32 * AutoMovieArchetypeUnits.INCH,
  stern: 0.6,
};
