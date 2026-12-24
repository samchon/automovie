import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";

/** Each dimension's unit. */
export const TABLE_UNITS: Readonly<
  Record<AutoMovieArchetypeTable.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  depth: "m",
  top: "m",
  perchDepth: "m",
  leg: "m",
  legInset: "m",
  knee: "m",
  panel: "m",
  pedestalWidth: "m",
  pedestalDepth: "m",
  pedestalInset: "m",
  gripInset: "m",
  gripOffset: "m",
  mass: "kg",
};
