import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const TABLE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeTable.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  length: "m",
  depth: "m",
  mass: "kg",
};
