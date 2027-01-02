import type { AutoMovieArchetypeForestAxe } from "../../../templates/props/tool/AutoMovieArchetypeForestAxe";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const FOREST_AXE_UNITS: Readonly<Record<AutoMovieArchetypeForestAxe.Dimension, AutoMovieModelUnit>> = {
  pollInset: "m", edge: "m", headLength: "m", headThickness: "m", bitThickness: "m",
  cheekLength: "m", bow: "m", headMass: "kg", length: "m", mass: "kg", handleDiameter: "m",
};
