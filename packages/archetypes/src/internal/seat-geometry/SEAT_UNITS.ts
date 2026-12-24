import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";

/** Metres for every size, degrees for the recline, kilograms for a place; places are counted. */
export const SEAT_UNITS: Readonly<
  Record<AutoMovieArchetypeSeat.Dimension, AutoMovieModelUnit>
> = {
  seatHeight: "m",
  seatDepth: "m",
  seatWidth: "m",
  backHeight: "m",
  armHeight: "m",
  footrestDrop: "m",
  footHeight: "m",
  slab: "m",
  panel: "m",
  leg: "m",
  arm: "m",
  armLength: "m",
  footrest: "m",
  lip: "m",
  board: "m",
  handRoom: "m",
  base: "m",
  hub: "m",
  column: "m",
  spoke: "m",
  caster: "m",
  casterWidth: "m",
  post: "m",
  tube: "m",
  recline: "degrees",
  gripInset: "m",
  gripOffset: "m",
  cornerGap: "m",
  cornerSpan: "m",
  cornerSide: "m",
  mass: "kg",
  places: "",
};
