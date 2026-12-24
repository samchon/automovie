import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSculptingStand } from "../../models/props/household/AutoMovieArchetypeSculptingStand";

/** Units of the stand's measurements. */
export const SCULPTING_STAND_UNITS: Readonly<
  Record<AutoMovieArchetypeSculptingStand.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  discDiameter: "m",
  discThickness: "m",
  columnDiameter: "m",
  baseDiameter: "m",
  baseThickness: "m",
  rimLength: "m",
  mass: "kg",
};
