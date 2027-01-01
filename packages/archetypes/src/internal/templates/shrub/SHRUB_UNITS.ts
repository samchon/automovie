import type { AutoMovieArchetypeShrub } from "../../../templates/nature/AutoMovieArchetypeShrub";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const SHRUB_UNITS: Readonly<Record<AutoMovieArchetypeShrub.Dimension, AutoMovieModelUnit>> = {
  height: "m", width: "m", mass: "kg", stemRise: "m", stemRun: "m", stemLength: "m",
};
