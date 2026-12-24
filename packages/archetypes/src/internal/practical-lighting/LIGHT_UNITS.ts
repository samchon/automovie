import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";

/** Common units for the practical-light measurement tables. */
export const LIGHT_UNITS: Readonly<
  Record<AutoMovieArchetypeLight.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  headDiameter: "m",
  headLength: "m",
  height: "m",
  shade: "m",
  cord: "m",
  overall: "m",
  stem: "m",
  base: "m",
  bail: "m",
  fount: "m",
  wire: "m",
  wick: "m",
  crown: "m",
  wall: "m",
  plate: "m",
  post: "m",
  spoke: "m",
  tube: "m",
  lift: "m",
  sway: "degrees",
  swayRest: "degrees",
  swayDrop: "m",
  swayRise: "m",
  shadeMass: "kg",
  mass: "kg",
};
