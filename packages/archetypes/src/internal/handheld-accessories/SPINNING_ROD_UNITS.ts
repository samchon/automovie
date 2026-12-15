import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSpinningRod } from "../../props/tool/AutoMovieArchetypeSpinningRod";

/** Each dimension's unit. */
export const SPINNING_ROD_UNITS: Readonly<
  Record<AutoMovieArchetypeSpinningRod.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  mass: "kg",
  retrieve: "m",
  crank: "m",
};
