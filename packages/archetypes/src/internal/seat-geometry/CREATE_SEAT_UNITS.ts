import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";

/** Metres for the seat geometry and kilograms for the mass per place. */
export const CREATE_SEAT_UNITS: Readonly<
  Record<AutoMovieArchetypeSeat.Dimension, AutoMovieModelUnit>
> = {
  seatHeight: "m",
  seatDepth: "m",
  seatWidth: "m",
  backHeight: "m",
  armHeight: "m",
  footrestDrop: "m",
  footHeight: "m",
  cornerSpan: "m",
  cornerSide: "m",
  mass: "kg",
};
