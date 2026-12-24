import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";

/** Each arrow dimension's unit, shared by its band and read model figures. */
export const ARROW_UNITS: Readonly<
  Record<AutoMovieArchetypeArrow.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
  pinch: "m",
  dragCoefficient: "",
  headLength: "m",
  headWidth: "m",
  headMass: "kg",
  featherLength: "m",
  featherHeight: "m",
  featherThickness: "m",
  featherPlace: "m",
  featherMass: "kg",
};
