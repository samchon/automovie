import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSkateboard } from "../../sport/equipment/AutoMovieArchetypeSkateboard";

/** Each skateboard dimension's unit. */
export const SKATEBOARD_UNITS: Readonly<
  Record<
    AutoMovieArchetypeSkateboard.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  width: "m",
  length: "m",
  wheelbase: "m",
  thickness: "m",
  truck: "m",
  wheel: "m",
  mass: "kg",
};
