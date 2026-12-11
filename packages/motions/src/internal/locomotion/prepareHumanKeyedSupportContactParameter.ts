import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * A refusal of a keyed support contact's parameter.
 * Parameter axis: The parameter refused.
 * Parameter value: Its value.
 * Parameter reason: Why it is refused.
 * Parameter fix: How the author fixes it.
 * Returns: The refusal.
 */
export function prepareHumanKeyedSupportContactParameter(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}
