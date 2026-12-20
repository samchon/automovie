import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";

/** Units recorded in the model's draw provenance. */
export const ESCALATOR_UNITS: Readonly<
  Record<AutoMovieArchetypeEscalator.Dimension, AutoMovieModelUnit>
> = {
  rise: "m",
  width: "m",
  handrail: "m",
  mass: "kg",
  incline: "degrees",
  flat: "m",
  level: "",
  upperRadius: "m",
  lowerRadius: "m",
};
