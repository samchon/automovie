import type { AutoMovieArchetypeFishingRod } from "../../../templates/props/tool/AutoMovieArchetypeFishingRod";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const FISHING_ROD_UNITS: Readonly<Record<AutoMovieArchetypeFishingRod.Dimension, AutoMovieModelUnit>> = {
  length: "m", mass: "kg", shaftDiameter: "m", gripLength: "m", blankDiameter: "m",
};
