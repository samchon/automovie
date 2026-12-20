import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";

/** Units of reference, authored and derived dinghy dimensions. */
export const DINGHY_UNITS: Readonly<
  Record<AutoMovieArchetypeDinghy.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  beam: "m",
  mainArea: "m2",
  boom: "m",
  luff: "m",
  mass: "kg",
};
