import type { AutoMovieArchetypeRake } from "../../../templates/props/tool/AutoMovieArchetypeRake";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const RAKE_UNITS: Readonly<Record<AutoMovieArchetypeRake.Dimension, AutoMovieModelUnit>> = {
  length: "m", width: "m", headSize: "m", reach: "m", thickness: "m",
  bladeHeight: "m", handleDiameter: "m", mass: "kg",
};
