import type { AutoMovieScalarJet2, IAutoMovieHumanTrunkQuadrant, IAutoMovieHumanTrunkSection } from "@automovie/interface";

export function fold(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  z: number,
): AutoMovieScalarJet2 {
  return side === "front" ? s.foldFront(z) : s.foldBack(z);
}
