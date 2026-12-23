import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";

/** Each cue table dimension's unit. */
export const CUE_TABLE_UNITS: Readonly<
  Record<AutoMovieArchetypeCueTable.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  height: "m",
  nose: "",
  ballDiameter: "m",
  rail: "m",
  mouth: "m",
  sideMouth: "m",
  bedDepth: "m",
  pocket: "m",
  bagWall: "m",
  bagDepth: "m",
  cut: "m",
  mass: "kg",
};
