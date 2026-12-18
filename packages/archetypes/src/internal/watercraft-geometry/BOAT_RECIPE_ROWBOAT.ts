import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/**
 * A rowboat's places no source read gives, each provisional: the forward
 * thwart's distance ahead of the rowing thwart, taken as the 32 in a
 * single-banked Navy boat's thwarts stand apart (USNI Proceedings, June
 * 1890), and the stern seat's front edge ahead of the transom. The oarlocks
 * stand amidships. The source to read is a rowboat's plan sheet. Searched for
 * #3497 without a figure: Whitehall plans' stern sheets and thwarts; the plan
 * sellers' pages (Glen-L, Bear Mountain's Ontario Whitehall, Mystic Seaport's
 * Llynholm and livery Whitehalls, Selway-Fisher) list the sheets and the
 * hull's dimensions only.
 */
export const BOAT_RECIPE_ROWBOAT: Readonly<AutoMovieArchetypeBoat.IRowboat> = {
  forward: 32 * AutoMovieArchetypeUnits.INCH,
  stern: 0.6,
};
