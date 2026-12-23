import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";


/*
 * The declared end is a real principal endpoint, never an interior cut or pole.
 */
export function constructionBoundaryEnd(
  chain: IAutoMovieLoftChain,
  side: "bottom" | "top",
): IAutoMovieLoftChain.ILayer {
  return chain.layers[side === "bottom" ? 0 : chain.layers.length - 1]!;
}
