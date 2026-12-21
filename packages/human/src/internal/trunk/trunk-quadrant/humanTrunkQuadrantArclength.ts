import type {
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkQuadrant } from "./humanTrunkQuadrant";
import { humanTrunkQuadrantDepth } from "./humanTrunkQuadrantDepth";
import { humanTrunkQuadrantSquare } from "./humanTrunkQuadrantSquare";

/**
 * Arclength of a side's base quadrant between two lateral shares, as a
 * polyline of 128 chords crowded toward the widest point, where the
 * quadrant's slope in zeta runs to infinity.
 *
 * @param s The section.
 * @param side The quadrant.
 * @param from Lateral share at one end.
 * @param to Lateral share at the other.
 * @returns The length, mm.
 */
export function humanTrunkQuadrantArclength(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  from: number,
  to: number,
): number {
  const lo: number = Math.min(from, to);
  const hi: number = Math.max(from, to);
  const span: number = hi - lo;
  const count: number = 128;
  const square: number = humanTrunkQuadrantSquare(s, side);
  const signedDepth: number =
    (side === "front" ? 1 : -1) * humanTrunkQuadrantDepth(s, side);
  const middle: number = s.middle;
  const width: number = s.width;
  let sum: number = 0;
  let lastX: number = middle + signedDepth * humanTrunkQuadrant(lo, square, 0);
  let lastZ: number = width * lo;

  for (let i: number = 1; i <= count; i++) {
    const u: number = i / count;
    const zeta: number = lo + span * (1 - (1 - u) ** 2);
    const px: number = middle + signedDepth * humanTrunkQuadrant(zeta, square, 0);
    const pz: number = width * zeta;
    sum += Math.hypot(px - lastX, pz - lastZ);
    lastX = px;
    lastZ = pz;
  }
  return sum;
}
