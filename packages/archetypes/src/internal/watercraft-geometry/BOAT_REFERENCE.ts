import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_FORMS } from "./BOAT_FORMS";
import { referBoat } from "./referBoat";

/** What `referBoat` gives each kind. */
export const BOAT_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeBoat.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>
  >
> = {
  rowboat: referBoat(BOAT_FORMS.rowboat),
  canoe: referBoat(BOAT_FORMS.canoe),
  launch: referBoat(BOAT_FORMS.launch),
};
