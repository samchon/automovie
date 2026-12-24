import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const SWITCH_UNITS: Readonly<
  Record<AutoMovieArchetypeSwitch.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  size: "m",
  width: "m",
  travel: "m",
  tilt: "degrees",
  faceDepth: "m",
  plateDepth: "m",
  margin: "m",
  mass: "kg",
  tiltLean: "degrees",
  tiltDip: "m",
};
