import type {
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkQuadrant } from "./humanTrunkQuadrant";
import { humanTrunkQuadrantDepth } from "./humanTrunkQuadrantDepth";
import { humanTrunkQuadrantSquare } from "./humanTrunkQuadrantSquare";

/**
 * The base point of a side at a lateral share, before the displacements.
 *
 * @param s The section.
 * @param side The quadrant.
 * @param zeta Lateral share of the half width.
 * @returns The point `[x, z]`, mm.
 */
export function humanTrunkQuadrantBase(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  zeta: number,
): IAutoMovieHumanTrunkQuadrant.BaseResult {
  const xi: number = humanTrunkQuadrant(
    zeta,
    humanTrunkQuadrantSquare(s, side),
    0,
  );
  const sign: number = side === "front" ? 1 : -1;

  return [
    s.middle + sign * humanTrunkQuadrantDepth(s, side) * xi,
    s.width * zeta,
  ];
}
