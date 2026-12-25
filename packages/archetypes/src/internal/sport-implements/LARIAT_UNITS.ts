import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";

/** Each dimension's unit. */
export const LARIAT_UNITS: Readonly<
  Record<AutoMovieArchetypeLariat.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  loop: "m",
  spoke: "m",
  hondoLength: "m",
  coilRadius: "m",
  slack: "m",
  holdLength: "m",
  close: "m",
  givenDiameter: "m",
  mass: "kg",
};
