import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";

/** Units of the seesaw's fixed post. */
export const SEESAW_UNITS: Readonly<
  Record<AutoMovieArchetypeSeesaw.Dimension, AutoMovieModelUnit>
> = {
  pivot: "m",
  length: "m",
  beamDepth: "m",
  postWidth: "m",
  mass: "kg",
};
