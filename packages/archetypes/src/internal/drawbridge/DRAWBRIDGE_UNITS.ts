import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";

/** Metres, and degrees for how far the leaf goes up. */
export const DRAWBRIDGE_UNITS: Readonly<
  Record<AutoMovieArchetypeDrawbridge.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  plank: "m",
  beam: "m",
  beamDepth: "m",
  joint: "m",
  pin: "m",
  raise: "degrees",
};
