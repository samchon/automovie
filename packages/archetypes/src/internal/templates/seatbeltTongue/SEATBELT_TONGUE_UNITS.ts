import type { AutoMovieModelUnit } from "@automovie/interface";

import type { SeatbeltTongueDimension } from "./SeatbeltTongueDimension";

export const SEATBELT_TONGUE_UNITS: Readonly<Record<SeatbeltTongueDimension, AutoMovieModelUnit>> = {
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
