import type { AutoMovieArchetypeHandSaw } from "../../../templates/props/tool/AutoMovieArchetypeHandSaw";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const HAND_SAW_UNITS: Readonly<Record<AutoMovieArchetypeHandSaw.Dimension, AutoMovieModelUnit>> = {
  bladeWidth: "m", blade: "m", sheet: "m", toothDepth: "m", cheekDiameter: "m",
  cheekSpacing: "m", gripDiameter: "m", gripLength: "m", length: "m", mass: "kg",
};
