import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBall } from "../../../sport/AutoMovieArchetypeBall";

/**
 * The recorded units of each dimension.
 */
export const UNITS: Readonly<
  Record<AutoMovieArchetypeBall.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  diameter: "m",
  length: "m",
  mass: "kg",
};
