import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/**
 * A canoe's seats' front edges from its middle, metres, each provisional: the
 * bow seat's 40 in ahead and the stern seat's 50 in astern, the middle of 48
 * to 52 in, as a builder quotes a 16 ft Chestnut Prospector's plans
 * (https://forums.wcha.org/threads/chestnut-prospector-stripper-seats.2027);
 * the source to read is the plans. Searched for #3497 without a maker's
 * figure: the Nova Craft Prospector 16's seat stations; owners' forums give
 * solo seats only, and the tandem rule they quote (the stern seat's front
 * edge as far aft as the bow seat's is forward) is no measurement.
 */
export const BOAT_RECIPE_CANOE: Readonly<AutoMovieArchetypeBoat.ICanoe> = {
  bow: 40 * AutoMovieArchetypeUnits.INCH,
  stern: 50 * AutoMovieArchetypeUnits.INCH,
};
