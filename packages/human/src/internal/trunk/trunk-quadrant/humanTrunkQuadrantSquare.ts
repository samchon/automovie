import type {
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

/**
 * Squareness of a side.
 *
 * @param s The section.
 * @param side The quadrant.
 * @returns The exponent n.
 */
export function humanTrunkQuadrantSquare(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
): number {
  return side === "front" ? s.squareFront : s.squareBack;
}
