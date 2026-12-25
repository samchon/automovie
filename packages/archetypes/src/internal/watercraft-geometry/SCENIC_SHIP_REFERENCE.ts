import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { SCENIC_SHIP_FORMS } from "./SCENIC_SHIP_FORMS";
import { referShip } from "./referShip";

/** What `referShip` gives each kind. */
export const SCENIC_SHIP_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeScenicShip.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeScenicShip.Dimension, number>>>
  >
> = {
  oared: referShip(SCENIC_SHIP_FORMS.oared.form),
  squareSail: referShip(SCENIC_SHIP_FORMS.squareSail.form),
  wheelhouse: referShip(SCENIC_SHIP_FORMS.wheelhouse.form),
};
