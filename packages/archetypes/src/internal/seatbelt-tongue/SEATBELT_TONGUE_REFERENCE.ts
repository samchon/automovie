import type { AutoMovieArchetypeSeatbeltTongue } from "../../models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";

/** An authored tongue that the cars' buckles take; no tongue was measured. */
export const SEATBELT_TONGUE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSeatbeltTongue.Dimension, number>
> = {
  width: 0.06,
  thickness: 0.0025,
  slotWidth: 0.048,
  slotHeight: 0.006,
  bladeWidth: 0.022,
  bladeLength: 0.02,
  gripHeight: 0.022,
  gripThickness: 0.012,
  mass: 0.05,
};
