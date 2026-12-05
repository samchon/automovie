import { HUMAN_TRUNK_QUADRANT_ORDER } from "./HUMAN_TRUNK_QUADRANT_ORDER";

/**
 * Phase of a knot.
 *
 * @param knot Knot index of the 256-control section.
 * @returns The phase, radians.
 */
export function humanTrunkQuadrantPhase(knot: number): number {
  return (2 * Math.PI * knot) / HUMAN_TRUNK_QUADRANT_ORDER;
}
