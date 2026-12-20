import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkQuadrant } from "./humanTrunkQuadrant";
import { humanTrunkQuadrantDepth } from "./humanTrunkQuadrantDepth";
import { humanTrunkQuadrantFold } from "./humanTrunkQuadrantFold";
import { humanTrunkQuadrantSquare } from "./humanTrunkQuadrantSquare";

/**
 * The jet at a midline: the point at zeta 0, the tangent across the
 * midline and the curvature of the parabola through the next guide, the
 * displacement's curvature added.
 *
 * @param s The section.
 * @param side The quadrant.
 * @param next Lateral share of the next guide.
 * @param folded Whether the displacement is added.
 * @returns The jet.
 */
export function humanTrunkQuadrantOnMidline(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  next: number,
  folded: boolean = true,
): IAutoMovieArcLengthJet {
  const d: number = humanTrunkQuadrantDepth(s, side);
  const xiNext: number = humanTrunkQuadrant(
    next,
    humanTrunkQuadrantSquare(s, side),
    0,
  );
  const sign: number = side === "front" ? 1 : -1;
  const [f0, , f2]: [number, number, number] = folded
    ? humanTrunkQuadrantFold(s, side, 0)
    : [0, 0, 0];

  // Through the next guide the midline's own parabola is
  // x = middle + sign d (1 - c zeta^2 / 2) with c = 2 (1 - xi) / zeta^2,
  // whose curvature is d c / w^2; the displacement's second derivative adds.
  const c: number = (2 * (1 - xiNext)) / (next * next);
  const kappa: number = (d * c) / (s.width * s.width) + f2;

  return {
    point: [s.middle + sign * (d - f0), 0],
    tangent: side === "front" ? [0, 1] : [0, -1],
    curvature: [-sign * kappa, 0],
  };
}
