import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";

/** Each dimension's unit, which its limit and any model's figure for it share. */
export const GLOVE_UNITS: Readonly<
  Record<AutoMovieArchetypeGlove.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  thickness: "m",
  mass: "kg",
  middleLength: "m",
  ringLength: "m",
  littleLength: "m",
  thumbLength: "m",
  thumbWidth: "m",
  heelLength: "m",
  fingerRoot: "m",
  tipLength: "m",
  tipShare: "",
  corner: "m",
  leather: "m",
  webTop: "m",
  webBottom: "m",
  webDepth: "m",
  webThickness: "m",
  webGap: "m",
  strapWidth: "m",
  backOpening: "m",
  pocketWidth: "m",
  pocketLength: "m",
  foldAngle: "degrees",
};
