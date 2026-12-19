import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const TENT_UNITS: Readonly<
  Record<AutoMovieArchetypeTent.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  ridge: "m",
  centre: "m",
  wall: "m",
  base: "m",
  endWidth: "m",
  door: "m",
  doorWidth: "m",
  innerWidth: "m",
  innerHeight: "m",
  mass: "kg",
};
