import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeDiveMask } from "../../props/equipment/AutoMovieArchetypeDiveMask";

/** Each dimension's unit, which its band shares. */
export const DIVE_MASK_UNITS: Readonly<
  Record<
    AutoMovieArchetypeDiveMask.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  width: "m",
  height: "m",
  mass: "kg",
};
