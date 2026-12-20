import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkQuadrant } from "./humanTrunkQuadrant";
import { humanTrunkQuadrantDepth } from "./humanTrunkQuadrantDepth";
import { humanTrunkQuadrantSquare } from "./humanTrunkQuadrantSquare";

/**
 * The jet at the widest point: the tangent runs toward the back, and the
 * curvature is the mean of the two quadrants' parabolas through the guides
 * either side of it, each in world terms, so both flank sectors share it.
 *
 * @param s The section.
 * @param before Lateral share of the guide in front of the widest point.
 * @param after Lateral share of the guide behind it.
 * @returns The jet.
 */
export function humanTrunkQuadrantOnWidest(
  s: IAutoMovieHumanTrunkSection,
  before: number,
  after: number,
): IAutoMovieArcLengthJet {
  function parabola(
    side: IAutoMovieHumanTrunkQuadrant.Side,
    share: number,
  ): number {
    const d: number = humanTrunkQuadrantDepth(s, side);
    const xi: number = humanTrunkQuadrant(
      share,
      humanTrunkQuadrantSquare(s, side),
      0,
    );

    // Near the widest point zeta = 1 - c xi^2 / 2, so z = w - w c xi^2 / 2
    // and the curvature is w c / d^2.
    const c: number = (2 * (1 - share)) / (xi * xi);

    return (s.width * c) / (d * d);
  }
  const kappa: number =
    (parabola("front", before) + parabola("back", after)) / 2;

  return {
    point: [s.middle, s.width],
    tangent: [-1, 0],
    curvature: [0, -kappa],
  };
}
