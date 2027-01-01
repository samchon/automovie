import type { AutoMovieArchetypeTableKnife } from "../../../templates/props/tool/AutoMovieArchetypeTableKnife";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const TABLE_KNIFE_UNITS: Readonly<Record<AutoMovieArchetypeTableKnife.Dimension, AutoMovieModelUnit>> = {
  blade: "m", bladeWidth: "m", bladeThickness: "m", gripDiameter: "m", gripLength: "m", length: "m", mass: "kg",
};
