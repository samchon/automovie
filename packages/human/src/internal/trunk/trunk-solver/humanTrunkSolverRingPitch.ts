import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { HUMAN_TRUNK_SHAPES_CROTCH_WIDTH } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_CROTCH_WIDTH";

/**
 * The control pitch of the crotch ring: its perimeter over its 256 controls.
 * Parameter radius: The hip tape over 2 pi, mm.
 * Returns: The pitch, mm.
 */
export function humanTrunkSolverRingPitch(radius: number): number {
  return (
    (2 * Math.PI * HUMAN_TRUNK_SHAPES_CROTCH_WIDTH * radius * 1.1) /
    HUMAN_TRUNK_QUADRANT_ORDER
  );
}
