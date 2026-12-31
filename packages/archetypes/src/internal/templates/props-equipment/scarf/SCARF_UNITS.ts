import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeScarf } from "../../../../templates/props/AutoMovieArchetypeScarf";

/** Units of every scarf measurement. */
export const SCARF_UNITS: Readonly<
  Record<AutoMovieArchetypeScarf.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  thickness: "m",
  arealMass: "kg/m2",
  neckRadius: "m",
  gatherDiameter: "m",
  tailWidth: "m",
  leftTailLength: "m",
  rightTailLength: "m",
  knotSize: "m",
  knotCut: "m",
  wrapRadius: "m",
  wound: "m",
};
