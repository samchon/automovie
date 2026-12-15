import type { AutoMovieArchetypeBeerTap } from "../../architecture/interior/AutoMovieArchetypeBeerTap";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BEER_TAP_UNITS: Readonly<
  Record<
    AutoMovieArchetypeBeerTap.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  mass: "kg",
};
