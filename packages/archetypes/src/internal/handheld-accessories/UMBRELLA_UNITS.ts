import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeUmbrella } from "../../props/household/AutoMovieArchetypeUmbrella";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const UMBRELLA_UNITS: Readonly<
  Record<AutoMovieArchetypeUmbrella.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  canopy: "m",
  gripDiameter: "m",
  mass: "kg",
};
