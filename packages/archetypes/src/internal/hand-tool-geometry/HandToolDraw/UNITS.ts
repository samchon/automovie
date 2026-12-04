import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";

import type { Dimension } from "./Dimension";

/** Units shared by the hand-tool bands and whole table-knife model records. */
export const UNITS: Readonly<
  Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  gripDiameter: "m",
  blade: "m",
  bladeWidth: "m",
  bowl: "m",
  mass: "kg",
};
