import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";

/** Units recorded in the model's draw provenance. */
export const SEESAW_UNITS: Readonly<
  Record<AutoMovieArchetypeSeesaw.Dimension, AutoMovieModelUnit>
> = {
  pivot: "m",
  length: "m",
  mass: "kg",
};
