import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";

/** Units of fixed reference dimensions. */
export const DINGHY_UNITS: Readonly<
  Record<AutoMovieArchetypeDinghy.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  beam: "m",
  mass: "kg",
};
