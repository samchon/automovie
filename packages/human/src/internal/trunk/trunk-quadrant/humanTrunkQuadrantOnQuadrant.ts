import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanSeamPublish } from "../../seam/seam/humanSeamPublish";
import { humanTrunkQuadrant } from "./humanTrunkQuadrant";
import { humanTrunkQuadrantDepth } from "./humanTrunkQuadrantDepth";
import { humanTrunkQuadrantFold } from "./humanTrunkQuadrantFold";
import { humanTrunkQuadrantSquare } from "./humanTrunkQuadrantSquare";

/**
 * The jet of a guide standing on a side's quadrant at an interior lateral
 * share, by arclength, in the direction of rising phase (front: z rising;
 * back: z falling).
 *
 * @param s The section.
 * @param side The quadrant.
 * @param zeta Lateral share of the guide.
 * @param folded Whether the displacement is added.
 * @returns The jet `(point, tangent, curvature vector)`.
 */
export function humanTrunkQuadrantOnQuadrant(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  zeta: number,
  folded: boolean = true,
): IAutoMovieArcLengthJet {
  const [xi, x1, x2]: [number, number, number] = humanTrunkQuadrant(
    zeta,
    humanTrunkQuadrantSquare(s, side),
  );
  const d: number = humanTrunkQuadrantDepth(s, side);
  const sign: number = side === "front" ? 1 : -1;
  const z: number = s.width * zeta;
  const [f0, f1, f2]: [number, number, number] = folded
    ? humanTrunkQuadrantFold(s, side, z)
    : [0, 0, 0];

  // With x(z) = middle + sign (d xi(z / w) - fold(z)), its derivatives in z
  // follow by the chain rule; the front runs with z rising and the back
  // against it, which changes the sign of the first derivative only.
  const point: number[] = [s.middle + sign * (d * xi - f0), z];
  const dx: number = sign * ((d * x1) / s.width - f1);
  const ddx: number = sign * ((d * x2) / (s.width * s.width) - f2);
  const run: number = side === "front" ? 1 : -1;

  return humanSeamPublish(point, [run * dx, run], [ddx, 0]);
}
