import { VISUAL_APPROXIMATION_POLICY } from "../visual-tolerance/VISUAL_APPROXIMATION_POLICY";

/**
 * Read the edge of a surface that a width of a solid cannot fall through, metres.
 *
 * Every point of a triangle lies within its longest edge of each corner. With half the width as that edge, a
 * triangle through the middle of a sheet has all of its corners in the sheet, so its dent stays whole.
 *
 * A width below the share of an extent by which a place may miss counts as that share of the greatest width.
 * Both sides of its dent are then closer together than each of them may lie off its place.
 *
 * @param width Width of the solid along one of its axes, metres.
 * @param widest Its greatest width, metres.
 */
export function thinEdge(width: number, widest: number): number {
  return Math.max(width, VISUAL_APPROXIMATION_POLICY.maxRelativePosition * widest) / 2;
}
