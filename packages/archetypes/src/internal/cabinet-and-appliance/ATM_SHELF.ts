import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAtmShelf } from "./IAtmShelf";

/**
 * An ATM's shelf, metres: its top 763 mm up, protruding 174 mm from the fascia
 * (NCR SS32 p. 9).
 */
export const ATM_SHELF: Readonly<IAtmShelf> = {
  height: 763 * AutoMovieArchetypeUnits.MILLIMETRE,
  out: 174 * AutoMovieArchetypeUnits.MILLIMETRE,
};
