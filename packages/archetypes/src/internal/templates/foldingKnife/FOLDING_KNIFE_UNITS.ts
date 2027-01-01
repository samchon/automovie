import type { AutoMovieArchetypeFoldingKnife } from "../../../templates/props/tool/AutoMovieArchetypeFoldingKnife";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const FOLDING_KNIFE_UNITS: Readonly<Record<AutoMovieArchetypeFoldingKnife.Dimension, AutoMovieModelUnit>> = {
  blade: "m", handle: "m", width: "m", thickness: "m", bladeThickness: "m", setback: "m",
  stud: "m", studRadius: "m", mass: "kg", bladeWidth: "m", slot: "m", pinRadius: "m",
  spacerHeight: "m", edgeThickness: "m", ricasso: "m", pointLength: "m", studStand: "m",
};
