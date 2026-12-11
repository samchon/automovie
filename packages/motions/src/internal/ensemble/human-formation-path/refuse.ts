import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Refuse a formation path parameter. */
export function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): never {
  throw createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}
