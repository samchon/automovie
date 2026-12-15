import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBall } from "../../sport/equipment/AutoMovieArchetypeBall";

/**
 * The recorded units of each dimension.
 */
export const BALL_BUILD_UNITS: Readonly<
  Record<AutoMovieArchetypeBall.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  diameter: "m",
  length: "m",
  mass: "kg",
};
