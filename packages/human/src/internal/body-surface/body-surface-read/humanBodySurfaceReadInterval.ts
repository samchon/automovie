import type { IAutoMovieLoftChain } from "@automovie/interface";

/**
 * Group name `<chain>/<k>` of the band between two station heights: k is
 * the principal interval containing the band's middle height.
 */
export function humanBodySurfaceReadInterval(
  target: IAutoMovieLoftChain,
  lower: number,
  upper: number,
): string {
  const middle: number = (lower + upper) / 2;
  let k: number = 0;
  while (k < target.layers.length - 2 && target.layers[k + 1]!.y <= middle)
    k++;
  return target.name + "/" + k.toString();
}
