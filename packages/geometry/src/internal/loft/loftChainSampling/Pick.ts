import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";


/** Accessor of a layer's Hermite-interpolated values and station slopes. */
export type Pick = (
  layer: IAutoMovieLoftChain.ILayer,
) => [readonly number[], readonly number[]];
