import type { IAutoMovieLoftChain } from "@automovie/interface";

export function endHeight(
  target: IAutoMovieLoftChain,
  end: "bottom" | "top",
): number {
  return end === "bottom"
    ? target.layers[0]!.y
    : target.layers[target.layers.length - 1]!.y;
}
