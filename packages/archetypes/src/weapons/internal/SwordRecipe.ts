import type { AutoMovieArchetypeSword } from "../AutoMovieArchetypeSword";
import { SWORD_BANDS } from "../constants/SWORD_BANDS";
import { SWORD_MODELS } from "../constants/SWORD_MODELS";

/*
 * The recipe values AutoMovieArchetypeSword publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace SwordRecipe {
  /* Each kind's read models whole, the default first. */
  export const MODELS: Readonly<{
    [K in AutoMovieArchetypeSword.Kind]?: Readonly<
      Record<
        AutoMovieArchetypeSword.IKindModels[K],
        Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>
      >
    >;
  }> = SWORD_MODELS;

  /* The band of each free dimension a model leaves, by kind. */
  export const BANDS: typeof SWORD_BANDS = SWORD_BANDS;
}
