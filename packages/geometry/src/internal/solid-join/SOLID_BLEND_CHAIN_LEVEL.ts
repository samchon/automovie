import type { IAutoMovieLoftSectionFrame } from "../../geometry/loft/IAutoMovieLoftSectionFrame";


/** The world's level frame: `u = +X`, `v = +Z`, normal `v x u = +Y`. */
export const SOLID_BLEND_CHAIN_LEVEL: IAutoMovieLoftSectionFrame = {
  origin: [0, 0, 0],
  u: [1, 0, 0],
  v: [0, 0, 1],
};
