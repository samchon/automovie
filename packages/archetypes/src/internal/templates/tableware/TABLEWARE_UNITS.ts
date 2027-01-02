import type { AutoMovieArchetypeTableware } from "../../../templates/props/household/AutoMovieArchetypeTableware";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const TABLEWARE_UNITS: Readonly<Record<AutoMovieArchetypeTableware.Dimension, AutoMovieModelUnit>> = {
  diameter: "m",
  length: "m",
  width: "m",
  height: "m",
  foot: "m",
  footLength: "m",
  footWidth: "m",
  corner: "m",
  thickness: "m",
  mass: "kg",
};
