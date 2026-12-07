import { HUMAN_PELVIC_SHARE_EXTENSION } from "./HUMAN_PELVIC_SHARE_EXTENSION";
import { HUMAN_PELVIC_SHARE_SHARE } from "./HUMAN_PELVIC_SHARE_SHARE";

/**
 * Read the nonnegative posterior pelvis tilt in degrees given left and right
 * clinical hip flexions. The share of the larger flexion is capped by the
 * other hip's available extension.
 */
export function humanPelvicShareTilt(left: number, right: number): number {
  // The share of the larger flexion, bounded so the less flexed thigh keeps
  // its world direction within its hip's extension range (derived); the
  // skeleton turns the pelvis back by this about its flexion axis.
  return Math.max(
    0,
    Math.min(
      HUMAN_PELVIC_SHARE_SHARE * Math.max(left, right),
      Math.min(left, right) + HUMAN_PELVIC_SHARE_EXTENSION,
    ),
  );
}
