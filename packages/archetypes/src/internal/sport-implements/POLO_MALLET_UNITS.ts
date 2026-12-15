import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypePoloMallet } from "../../sport/equipment/AutoMovieArchetypePoloMallet";

/** Each dimension's unit. */
export const POLO_MALLET_UNITS: Readonly<
  Record<
    AutoMovieArchetypePoloMallet.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  headLength: "m",
  headDiameter: "m",
  gripDiameter: "m",
  mass: "kg",
};
