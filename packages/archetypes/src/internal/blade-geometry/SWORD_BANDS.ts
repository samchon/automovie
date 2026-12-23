import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";

/**
 * No range of a blade was read at a source. Published figures live in
 * `SWORD_MODELS`; every other dimension is the author's.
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
