import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypePoolWater } from "../../sport/field/AutoMovieArchetypePoolWater";

/** Both horizontal spans are measured in metres. */
export const POOL_WATER_UNITS: Readonly<
  Record<
    AutoMovieArchetypePoolWater.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  width: "m",
  length: "m",
};
