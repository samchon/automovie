import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { WornPropDrawDimension } from "./WornPropDrawDimension";

/** Shared physical units for the four wearable dimension records. */
export const WORN_PROP_DRAW_UNITS: Readonly<
  Record<WornPropDrawDimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
