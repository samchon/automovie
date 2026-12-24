import type { ILongImplementDrawKindModels } from "./ILongImplementDrawKindModels";
import type { LongImplementDrawFigures } from "./LongImplementDrawFigures";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";

/**
 * Fishing rods, each with its own length and mass.
 *
 * @reference Daiwa, Ninja X Spin specifications,
 *   https://www.daiwa.com/scandinavia/product/n753a5g: the length and weight of
 *   the seven rods, by their model numbers.
 */
export const LONG_IMPLEMENT_DRAW_MODELS: Readonly<{
  [K in LongImplementDrawKind]?: Readonly<Record<ILongImplementDrawKindModels[K], LongImplementDrawFigures>>;
}> = {
  fishingRod: {
    NJX602MLFS: { length: 1.83, mass: 0.106 },
    NJX702MLFS: { length: 2.13, mass: 0.131 },
    NJX702MHFS: { length: 2.13, mass: 0.133 },
    NJX802MLFS: { length: 2.44, mass: 0.141 },
    NJX802MHFS: { length: 2.44, mass: 0.157 },
    NJX802HFS: { length: 2.44, mass: 0.165 },
    NJX902MLFS: { length: 2.74, mass: 0.178 },
  },
};
