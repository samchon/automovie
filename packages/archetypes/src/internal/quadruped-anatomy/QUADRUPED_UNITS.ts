import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";

/** Units of a four-legged animal's dimensions. */
export const QUADRUPED_UNITS: Readonly<
  Record<AutoMovieArchetypeQuadrupedBody.Dimension, AutoMovieModelUnit>
> = {
  withersHeight: "m",
  girth: "m",
  mass: "kg",
  collarWidth: "m",
  tempo: "",
};
