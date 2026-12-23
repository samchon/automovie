import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";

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
  jawLean: "degrees",
  wingRise: "m",
  wingAcross: "m",
  wingBack: "m",
  mass: "kg",
};
