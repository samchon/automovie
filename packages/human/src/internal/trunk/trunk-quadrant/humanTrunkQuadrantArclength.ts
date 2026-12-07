import type {
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkQuadrantBase } from "./humanTrunkQuadrantBase";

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
  const count: number = 128;
  let sum: number = 0;
  let last: [number, number] = humanTrunkQuadrantBase(s, side, lo);

  for (let i: number = 1; i <= count; i++) {
    const u: number = i / count;
    const p: [number, number] = humanTrunkQuadrantBase(
      s,
      side,
      lo + (hi - lo) * (1 - (1 - u) ** 2),
    );
    sum += Math.hypot(p[0] - last[0], p[1] - last[1]);
    last = p;
  }
  return sum;
}
