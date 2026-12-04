import type { IAutoMovieLoftChain } from "@automovie/interface";

export function station(
  chain: IAutoMovieLoftChain,
  end: "bottom" | "top",
): number {
  return chain.layers[end === "bottom" ? 0 : chain.layers.length - 1]!.y;
}
