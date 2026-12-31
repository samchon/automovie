import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../../../../templates/props/AutoMovieArchetypeHairClip";

/** Units of every hair clip measurement. */
export const HAIR_CLIP_UNITS: Readonly<
  Record<AutoMovieArchetypeHairClip.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  length: "m",
  thickness: "m",
  jawAngle: "degrees",
  ring: "m",
  wingWidth: "m",
  wingSpread: "m",
  crimp: "m",
  mass: "kg",
};
