import type { IAutoMovieLoftChain } from "@automovie/interface";

/**
 * A station clamped into a chain's range.
 */
export function humanBodyStripClamp(
  chain: IAutoMovieLoftChain,
  s: number,
): number {
  return Math.min(
    chain.layers[chain.layers.length - 1]!.y,
    Math.max(chain.layers[0]!.y, s),
  );
}
