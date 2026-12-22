import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/**
 * A canoe's seats' front edges from its middle, metres.
 *
 * They are the bow seat's 40 in ahead and the middle of the stern seat's 48 to
 * 52 in astern, as a builder quotes a 16 ft Chestnut Prospector's plans
 * (https://forums.wcha.org/threads/chestnut-prospector-stripper-seats.2027).
 */
export const BOAT_RECIPE_CANOE: Readonly<AutoMovieArchetypeBoat.ICanoe> = {
  bow: 40 * AutoMovieArchetypeUnits.INCH,
  stern: 50 * AutoMovieArchetypeUnits.INCH,
};
