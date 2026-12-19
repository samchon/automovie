import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";

/** Each vaulting table dimension's unit. */
export const VAULTING_TABLE_UNITS: Readonly<
  Record<AutoMovieArchetypeVaultingTable.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  width: "m",
  mass: "kg",
};
