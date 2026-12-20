import type { IAutoMovieLoftChain } from "@automovie/interface";

/** Accessor of a layer's Hermite-interpolated values and station slopes. */
export type Pick = (
  layer: IAutoMovieLoftChain.ILayer,
) => [readonly number[], readonly number[]];
