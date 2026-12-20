import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCloth } from "../../models/props/household/AutoMovieArchetypeCloth";

/** Each cloth dimension's unit. */
export const CLOTH_UNITS: Readonly<
  Record<AutoMovieArchetypeCloth.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  thickness: "m",
  arealMass: "kg/m2",
  staffMass: "kg",
  staffLength: "m",
  staffDiameter: "m",
};
