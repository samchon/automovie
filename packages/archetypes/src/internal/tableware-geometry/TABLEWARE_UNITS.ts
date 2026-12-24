import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";

/** Unit table shared by the catalogue figures and the reference. */
export const TABLEWARE_UNITS: Readonly<
  Record<AutoMovieArchetypeTableware.Dimension, AutoMovieModelUnit>
> = {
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
