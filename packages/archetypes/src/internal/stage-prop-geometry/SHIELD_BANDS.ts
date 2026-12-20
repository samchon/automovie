import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";

/**
 * Cited bands left free by shield models, by kind. Buckler figures live in
 * `SHIELD_MODELS`; round and strapped shields require explicit author inputs.
 */
export const SHIELD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeShield.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeShield.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  buckler: {},
  round: {},
  strapped: {},
};
