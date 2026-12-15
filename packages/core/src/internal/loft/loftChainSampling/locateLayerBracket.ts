import type { IAutoMovieLoftChain } from "@automovie/interface";

/** Locate the right-hand interval, clamping to the end spans for cap queries. */
export function locateLayerBracket(
  layers: readonly IAutoMovieLoftChain.ILayer[],
  station: number,
): [number, number] {
  let lo: number = 0;
  let hi: number = layers.length - 1;
  while (hi - lo > 1) {
    const mid: number = (lo + hi) >> 1;
    if (layers[mid]!.y <= station) lo = mid;
    else hi = mid;
  }
  return [lo, hi];
}
