import type { AutoMovieArchetypeUmbrella } from "../../../templates/props/household/AutoMovieArchetypeUmbrella";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const UMBRELLA_UNITS: Readonly<Record<AutoMovieArchetypeUmbrella.Dimension, AutoMovieModelUnit>> = {
  length: "m",
  canopy: "m",
  gripDiameter: "m",
  mass: "kg",
};
