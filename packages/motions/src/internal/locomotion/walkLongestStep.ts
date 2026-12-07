import { WALK_CONTACT_FLEXION } from "./WALK_CONTACT_FLEXION";
import { WALK_REACH_EXTENSION } from "./WALK_REACH_EXTENSION";

/**
 * The longest walking step, hip heights: the trailing leg at the thigh's
 * largest extension (`walkReach.EXTENSION`, the hip's range less its margin)
 * and the leading leg at its flexion at initial contact (`CONTACT_FLEXION`),
 * both straight from one hip over the floor, put the ankles `sin(EXTENSION) +
 * sin(CONTACT_FLEXION)` hip heights apart; a longer step would ask the
 * trailing hip past its range at toe-off.
 * Returns: Hip heights, about 0.81.
 */
export function walkLongestStep(): number {
  return (
    Math.sin((WALK_REACH_EXTENSION * Math.PI) / 180) +
    Math.sin((WALK_CONTACT_FLEXION * Math.PI) / 180)
  );
}
