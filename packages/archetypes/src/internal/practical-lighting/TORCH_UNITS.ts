import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";

/** Units used by both recorded flashlight models. */
export const TORCH_UNITS: Readonly<
  Record<AutoMovieArchetypeTorch.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
