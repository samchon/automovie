import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";

/** Each vaulting table dimension's unit. */
export const VAULTING_TABLE_UNITS: Readonly<
  Record<AutoMovieArchetypeVaultingTable.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  width: "m",
  baseThickness: "m",
  columnDiameter: "m",
  topThickness: "m",
  noseLength: "m",
  noseDrop: "m",
  mass: "kg",
};
