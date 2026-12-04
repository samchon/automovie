import type { IAutoMovieLoftChain } from "@automovie/interface";

/*
 * Accessor of one Hermite-interpolated array of a layer: values and station
 * slopes.
 */
export type Pick = (
  layer: IAutoMovieLoftChain.ILayer,
) => [readonly number[], readonly number[]];
