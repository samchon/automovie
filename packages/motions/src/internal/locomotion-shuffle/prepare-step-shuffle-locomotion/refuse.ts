import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Name the option that prevents a lateral shuffle. */
export function refuse(axis: string, value: unknown, fix: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    reason: `the lateral shuffle cannot use ${axis} as given`,
    fix,
  });
}
