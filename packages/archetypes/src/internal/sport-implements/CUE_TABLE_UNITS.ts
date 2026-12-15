import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCueTable } from "../../sport/court/AutoMovieArchetypeCueTable";

/** Each cue table dimension's unit. */
export const CUE_TABLE_UNITS: Readonly<
  Record<AutoMovieArchetypeCueTable.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  length: "m",
  height: "m",
  nose: "",
  rail: "m",
  mass: "kg",
};
