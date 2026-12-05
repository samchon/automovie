import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";

/**
 * Each dimension's unit, which its band and any model's figure for it share.
 */
export const SMOKING_PROP_DRAW_UNITS: Readonly<
  Record<SmokingPropDrawDimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  diameter: "m",
  width: "m",
  filter: "m",
  mass: "kg",
};
