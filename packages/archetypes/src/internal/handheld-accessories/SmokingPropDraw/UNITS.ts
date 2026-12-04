import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";

import type { Dimension } from "./Dimension";

/**
 * Each dimension's unit, which its band and any model's figure for it share.
 */
export const UNITS: Readonly<
  Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  diameter: "m",
  width: "m",
  filter: "m",
  mass: "kg",
};
