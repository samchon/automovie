import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFaceMask } from "../../models/props/equipment/AutoMovieArchetypeFaceMask";

/** Units of every face mask measurement. */
export const FACE_MASK_UNITS: Readonly<
  Record<AutoMovieArchetypeFaceMask.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  thickness: "m",
  loopReach: "m",
  mass: "kg",
  wireTurn: "degrees",
  wireRest: "degrees",
  cheekWidth: "m",
  wireHeight: "m",
  wireDepth: "m",
  wingWidth: "m",
  wingHeight: "m",
};
