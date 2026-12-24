import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";

/** Each dimension's unit, which its band shares. */
export const SCUBA_SET_UNITS: Readonly<
  Record<AutoMovieArchetypeScubaSet.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
  jacketWidth: "m",
  jacketHeight: "m",
  jacketDepth: "m",
  plateDepth: "m",
  bandWidth: "m",
  bandHeight: "m",
  valveDiameter: "m",
  valveHeight: "m",
  firstDiameter: "m",
  hoseDiameter: "m",
  hoseSide: "m",
  secondDiameter: "m",
  secondDepth: "m",
  mouthSide: "m",
  mouthRise: "m",
  mouthReach: "m",
};
