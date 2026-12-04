import type { IAutoMovieHumanTrunkQuadrant, IAutoMovieHumanTrunkSection } from "@automovie/interface";

export function depth(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
): number {
  return side === "front" ? s.front - s.middle : s.middle - s.back;
}
