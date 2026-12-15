import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeVaultingTable } from "../../sport/court/AutoMovieArchetypeVaultingTable";

/** Each vaulting table dimension's unit. */
export const VAULTING_TABLE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeVaultingTable.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  length: "m",
  width: "m",
  mass: "kg",
};
