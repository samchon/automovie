import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/**
 * A canoe's and a launch's draft, metres, a provisional value each: no source
 * read gives a canoe's (searched for #3497: makers' and dealers'
 * specification pages of Nova Craft, Wenonah, Old Town, Swift and Northstar
 * canoes state length, beam, depth and capacity, not draft; Paddling
 * Magazine's sizing guide gives freeboard under load, not draft); the launch
 * takes the Royal Navy 32 ft cutter's 18 in
 * (https://bmpt.org.uk/pnbpt_historic_boats/32-Ft-Naval-Cutter/index.htm), a
 * boat of its size, since the Peake boat's is not given. A rowboat draws its
 * own band.
 */
export const BOAT_RECIPE_DRAFT: Readonly<Record<AutoMovieArchetypeBoat.Kind, number>> = {
  rowboat: 0.15,
  canoe: 0.1,
  launch: 18 * AutoMovieArchetypeUnits.INCH,
};
