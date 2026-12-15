import type { AutoMovieArchetypeValve } from "../../architecture/structure/AutoMovieArchetypeValve";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const VALVE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeValve.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  bore: "m",
  height: "m",
  wheel: "m",
  mass: "kg",
};
