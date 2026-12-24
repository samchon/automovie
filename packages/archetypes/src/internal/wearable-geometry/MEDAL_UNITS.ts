import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMedal } from "../../models/props/equipment/AutoMovieArchetypeMedal";

/** Each dimension's unit, which its band shares. */
export const MEDAL_UNITS: Readonly<
  Record<AutoMovieArchetypeMedal.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  ribbon: "m",
  mass: "kg",
  ribbonWidth: "m",
  ribbonThickness: "m",
  slack: "m",
  thickness: "m",
  holdHeight: "m",
};
