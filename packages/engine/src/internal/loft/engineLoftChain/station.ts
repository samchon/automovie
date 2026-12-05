import type { IAutoMovieLoftChain } from "@automovie/interface";

/** Station of the chain's bottom or top layer. */
export function station(
  chain: IAutoMovieLoftChain,
  end: "bottom" | "top",
): number {
  return chain.layers[end === "bottom" ? 0 : chain.layers.length - 1]!.y;
}
