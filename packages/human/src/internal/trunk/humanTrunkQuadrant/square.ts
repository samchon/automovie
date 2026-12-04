import type { IAutoMovieHumanTrunkQuadrant, IAutoMovieHumanTrunkSection } from "@automovie/interface";

export function square(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
): number {
  return side === "front" ? s.squareFront : s.squareBack;
}
