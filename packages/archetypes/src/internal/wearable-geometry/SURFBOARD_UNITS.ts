import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSurfboard } from "../../sport/equipment/AutoMovieArchetypeSurfboard";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const SURFBOARD_UNITS: Readonly<
  Record<
    AutoMovieArchetypeSurfboard.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  width: "m",
  thickness: "m",
  mass: "kg",
};
