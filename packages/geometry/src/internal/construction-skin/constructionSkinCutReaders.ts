import type { IPreparedConstructionSkinCut } from "./IPreparedConstructionSkinCut";

/**
 * Package-private registry mapping an admitted skin cut (or its `at` reader)
 * to its lower-order `pointAt` and `jet1At` fast paths.
 */
export const constructionSkinCutReaders: WeakMap<
  object,
  IPreparedConstructionSkinCut
> = new WeakMap();
