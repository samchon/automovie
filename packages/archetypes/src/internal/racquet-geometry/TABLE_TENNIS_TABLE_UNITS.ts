import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";

/** Each table tennis table dimension's unit. */
export const TABLE_TENNIS_TABLE_UNITS: Readonly<
  Record<AutoMovieArchetypeTableTennisTable.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  net: "m",
  overhang: "m",
  netThickness: "m",
  netBand: "m",
  netMesh: "m",
  twine: "m",
  netDensity: "",
  post: "m",
  clamp: "m",
  clampWidth: "m",
  clampThickness: "m",
  top: "m",
  leg: "m",
  inset: "m",
  mass: "kg",
};
