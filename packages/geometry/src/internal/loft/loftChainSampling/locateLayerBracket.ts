import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";


/** Locate the right-hand interval, clamping to the end spans for cap queries. */
export function locateLayerBracket(
  layers: readonly IAutoMovieLoftChain.ILayer[],
  station: number,
): [number, number] {
  const count: number = layers.length;
  let low: number = 0;
  let high: number = count - 2;
  while (low < high) {
    const mid: number = low + Math.ceil((high - low) / 2);
    if (layers[mid]!.y <= station) low = mid;
    else high = mid - 1;
  }
  return [low, low + 1 < count ? low + 1 : count - 1];
}
