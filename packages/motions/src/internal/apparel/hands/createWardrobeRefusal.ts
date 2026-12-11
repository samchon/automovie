import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { wardrobeFinding } from "./wardrobeFinding";

/**
 * Reject incomplete authorship or a geometric fit that the wearer cannot
 * take.
 */
export function createWardrobeRefusal(
  axis: string,
  value: unknown,
  reason: string,
): HumanMotionAbort {
  return createHumanMotionAbort(wardrobeFinding(axis, value, reason));
}
