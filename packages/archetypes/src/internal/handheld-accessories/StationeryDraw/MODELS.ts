import type { Kind } from "./Kind";
import type { IKindModels } from "./IKindModels";
import type { Figures } from "./Figures";

/**
 * Whole board dimensions and mass for the two Esselte clipboards. Both bodies
 * share a 232 by 349 millimetre face and 3 millimetre thickness. `56055`
 * comes first and has the seedless default mass.
 *
 * @see https://docs.rs-online.com/6055/A700000015150044.pdf
 * @see https://docs.rs-online.com/86b9/A700000015142764.pdf
 */
export const MODELS: Readonly<{
  [K in Kind]?: Readonly<Record<IKindModels[K], Figures>>;
}> = {
  clipboard: {
    "56055": { width: 0.232, length: 0.349, thickness: 0.003, mass: 0.168 },
    "604037": { width: 0.232, length: 0.349, thickness: 0.003, mass: 0.19 },
  },
};
