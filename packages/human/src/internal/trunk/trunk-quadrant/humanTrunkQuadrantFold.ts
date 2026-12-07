import type {
  AutoMovieScalarJet2,
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

/**
 * The displacement of a side at a lateral place with its z derivatives.
 *
 * @param s The section.
 * @param side The quadrant.
 * @param z Lateral place, mm.
 * @returns `[f, f_z, f_zz]`, mm.
 */
export function humanTrunkQuadrantFold(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  z: number,
): AutoMovieScalarJet2 {
  return side === "front" ? s.foldFront(z) : s.foldBack(z);
}
