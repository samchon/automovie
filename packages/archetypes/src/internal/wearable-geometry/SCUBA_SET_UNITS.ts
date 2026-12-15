import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeScubaSet } from "../../props/equipment/AutoMovieArchetypeScubaSet";

/** Each dimension's unit, which its band shares. */
export const SCUBA_SET_UNITS: Readonly<
  Record<
    AutoMovieArchetypeScubaSet.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
