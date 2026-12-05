import type { IAutoMovieLoftChain } from "@automovie/interface";

/**
 * Find the layers bracketing a station.
 *
 * Throws outside the chain.
 */
export function readLoftChainLayerBracket(
  chain: IAutoMovieLoftChain,
  s: number,
): [number, number] {
  const layers: readonly IAutoMovieLoftChain.ILayer[] = chain.layers;
  const bottom: number = layers[0]!.y;
  const top: number = layers[layers.length - 1]!.y;
  if (s < bottom - 1e-9 || s > top + 1e-9)
    throw new Error(`Station ${s} is outside chain ${chain.name}`);

  // Binary search over the sorted layer stations.
  let lo: number = 0;
  let hi: number = layers.length - 1;
  while (hi - lo > 1) {
    const mid: number = (lo + hi) >> 1;
    if (layers[mid]!.y <= s) lo = mid;
    else hi = mid;
  }
  return [lo, hi];
}
