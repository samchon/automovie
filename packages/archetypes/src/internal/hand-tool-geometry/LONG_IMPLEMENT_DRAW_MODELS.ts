import type { ILongImplementDrawKindModels } from "./ILongImplementDrawKindModels";
import type { LongImplementDrawFigures } from "./LongImplementDrawFigures";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";

/**
 * Each kind's models whole, the default first, length and mass: 183 cm and
 * 106 g, 213 cm and 131 g, 213 cm and 133 g, 244 cm and 141, 157 and 165 g,
 * and 274 cm and 178 g (Daiwa Ninja X Spin specifications,
 * https://www.daiwa.com/scandinavia/product/n753a5g).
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
