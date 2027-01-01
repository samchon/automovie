import type { AutoMovieArchetypeHammer } from "../../../templates/props/tool/AutoMovieArchetypeHammer";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const HAMMER_UNITS: Readonly<Record<AutoMovieArchetypeHammer.Dimension, AutoMovieModelUnit>> = {
  headMass: "kg", headHeight: "m", headWidth: "m", headSpan: "m", peenLength: "m",
  neckDiameter: "m", clawGap: "m", clawThickness: "m", clawDrop: "m", gripDiameter: "m",
  gripLength: "m", length: "m", mass: "kg",
};
