import type { AutoMovieArchetypeShavingRazor } from "../../../templates/props/tool/AutoMovieArchetypeShavingRazor";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const SHAVING_RAZOR_UNITS: Readonly<Record<AutoMovieArchetypeShavingRazor.Dimension, AutoMovieModelUnit>> = {
  width: "m", headLength: "m", headHeight: "m", headWidth: "m", length: "m",
  mass: "kg", pivot: "degrees", bladeRise: "m",
};
