import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSwimFin } from "../../props/equipment/AutoMovieArchetypeSwimFin";

/** Each dimension's unit, which its band shares. */
export const SWIM_FIN_UNITS: Readonly<
  Record<
    AutoMovieArchetypeSwimFin.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  width: "m",
  mass: "kg",
};
