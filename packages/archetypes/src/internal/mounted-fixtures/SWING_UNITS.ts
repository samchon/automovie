import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";

/** Units recorded in the model's draw provenance. */
export const SWING_UNITS: Readonly<
  Record<AutoMovieArchetypeSwing.Dimension, AutoMovieModelUnit>
> = {
  pivot: "m",
  clearance: "m",
  seatWidth: "m",
  seatDepth: "m",
  grip: "m",
  mass: "kg",
};
