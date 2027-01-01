import type { AutoMovieArchetypeGrass } from "../../../templates/nature/AutoMovieArchetypeGrass";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const GRASS_UNITS: Readonly<Record<AutoMovieArchetypeGrass.Dimension, AutoMovieModelUnit>> = {
  height: "m", width: "m", blade: "m", bladeWidth: "m", mass: "kg",
};
