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
  slotRib: "m",
  bladeWidth: "m",
  bladeLength: "m",
  windowWidth: "m",
  windowHeight: "m",
  windowRib: "m",
  gripHeight: "m",
  gripThickness: "m",
  mass: "kg",
};
