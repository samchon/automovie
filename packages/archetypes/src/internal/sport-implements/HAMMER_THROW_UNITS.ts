import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";

/** Each hammer dimension's unit. */
export const HAMMER_THROW_UNITS: Readonly<
  Record<AutoMovieArchetypeHammerThrow.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  handleDiameter: "m",
  handleWidth: "m",
  handleDepth: "m",
  braceDiameter: "m",
  wireDiameter: "m",
  mass: "kg",
};
