import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";

/** Units used consistently in applicable bands and complete model records. */
export const GROOMING_PROP_DRAW_UNITS: Readonly<
  Record<GroomingPropDrawDimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  width: "m",
  thickness: "m",
  mass: "kg",
};
