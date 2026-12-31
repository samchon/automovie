import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHairTie } from "../../../../../templates/props/AutoMovieArchetypeHairTie";

/** Units of every hair tie measurement. */
export const HAIR_TIE_UNITS: Readonly<
  Record<AutoMovieArchetypeHairTie.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  thickness: "m",
  stretch: "m",
  widest: "m",
  mass: "kg",
};
