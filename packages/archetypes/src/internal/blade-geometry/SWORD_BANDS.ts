import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";

/**
 * Cited bands left free by blade models, by kind. Published figures live in
 * `SWORD_MODELS`; unmeasured dimensions require explicit author inputs.
 */
export const SWORD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeSword.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeSword.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  longsword: {},
  armingSword: {},
  sabre: {},
  katana: {},
  rapier: {},
  dagger: {},
  knife: {},
};
