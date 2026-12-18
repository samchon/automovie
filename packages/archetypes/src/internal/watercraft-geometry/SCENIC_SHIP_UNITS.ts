import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";

/**
 * SI units for the recorded staging dimensions.
 */
export const SCENIC_SHIP_UNITS: Readonly<
  Record<AutoMovieArchetypeScenicShip.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  beam: "m",
  draft: "m",
  freeboard: "m",
  mass: "kg",
};
