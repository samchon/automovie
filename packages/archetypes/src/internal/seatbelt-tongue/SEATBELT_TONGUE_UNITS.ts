import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSeatbeltTongue } from "../../models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";

/** Units of the tongue's measurements. */
export const SEATBELT_TONGUE_UNITS: Readonly<
  Record<AutoMovieArchetypeSeatbeltTongue.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  thickness: "m",
  slotWidth: "m",
  slotHeight: "m",
  bladeWidth: "m",
  bladeLength: "m",
  gripHeight: "m",
  gripThickness: "m",
  mass: "kg",
};
