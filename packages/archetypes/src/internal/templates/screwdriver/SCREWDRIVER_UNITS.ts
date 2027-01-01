import type { AutoMovieArchetypeScrewdriver } from "../../../templates/props/tool/AutoMovieArchetypeScrewdriver";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const SCREWDRIVER_UNITS: Readonly<Record<AutoMovieArchetypeScrewdriver.Dimension, AutoMovieModelUnit>> = {
  blade: "m", shankDiameter: "m", tipLength: "m", tipThickness: "m", tipWidth: "m",
  tipEdge: "m", gripDiameter: "m", gripLength: "m", length: "m", mass: "kg",
};
