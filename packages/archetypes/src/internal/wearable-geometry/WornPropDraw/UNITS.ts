import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";

import type { Dimension } from "./Dimension";

/** Shared physical units for the four wearable dimension records. */
export const UNITS: Readonly<
  Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
