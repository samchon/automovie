import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";

import type { Dimension } from "./Dimension";

/** Measurement units for free dimensions and catalogue figures. */
export const UNITS: Readonly<
  Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  height: "m",
  thickness: "m",
  mass: "kg",
};
