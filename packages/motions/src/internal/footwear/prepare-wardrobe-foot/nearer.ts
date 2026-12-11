import type { HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/**
 * Whether one refusal's miss is nearer than another's: a measured miss under
 * an unmeasured one, a smaller under a larger.
 */
export function nearer(
  a: HumanMotionAbort,
  b: HumanMotionAbort,
): boolean {
  if (typeof a.value !== "number") return false;
  return typeof b.value !== "number" || a.value < b.value;
}
