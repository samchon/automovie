import type {
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

/**
 * Depth of a side from the widest point.
 *
 * @param s The section.
 * @param side The quadrant.
 * @returns The depth, mm.
 */
export function humanTrunkQuadrantDepth(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
): number {
  return side === "front" ? s.front - s.middle : s.middle - s.back;
}
