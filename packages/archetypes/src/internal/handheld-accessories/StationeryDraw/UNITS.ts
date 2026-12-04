import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";

import type { Dimension } from "./Dimension";

/** Units shared by each kind's bands and catalogue measurements. */
export const UNITS: Readonly<
  Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  length: "m",
  thickness: "m",
  mass: "kg",
};
