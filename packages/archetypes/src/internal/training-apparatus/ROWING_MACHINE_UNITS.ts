import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";

/** Each rowing machine dimension's unit. */
export const ROWING_MACHINE_UNITS: Readonly<
  Record<AutoMovieArchetypeRowingMachine.Dimension, AutoMovieModelUnit>
> = {
  seatHeight: "m",
  length: "m",
  width: "m",
  handleWidth: "m",
  mass: "kg",
};
