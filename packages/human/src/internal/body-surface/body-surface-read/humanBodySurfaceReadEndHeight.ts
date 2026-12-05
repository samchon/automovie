import type { IAutoMovieLoftChain } from "@automovie/interface";

/** Height of a chain's bottom or top principal layer in mm. */
export function humanBodySurfaceReadEndHeight(
  target: IAutoMovieLoftChain,
  end: "bottom" | "top",
): number {
  return end === "bottom"
    ? target.layers[0]!.y
    : target.layers[target.layers.length - 1]!.y;
}
