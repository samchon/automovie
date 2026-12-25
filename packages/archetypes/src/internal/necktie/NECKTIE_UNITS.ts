import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";

/** Units of every necktie and bow tie measurement. */
export const NECKTIE_UNITS: Readonly<
  Record<AutoMovieArchetypeNecktie.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  bladeWidth: "m",
  tailWidth: "m",
  knotDrop: "m",
  wingSpan: "m",
  wingHeight: "m",
  knotSize: "m",
  collarRadius: "m",
  thickness: "m",
  knotBase: "m",
  tailRise: "m",
  knotHeight: "m",
  wingNeck: "m",
  mass: "kg",
};
