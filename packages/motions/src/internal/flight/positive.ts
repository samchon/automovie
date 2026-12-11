import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * Refuse a value that is not positive.
 */
export function positive(axis: string, value: number, unit: string): void {
  if (value <= 0)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis,
      value,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit,
        open: "minimum",
      },
      reason: `the flight's ${axis} must be positive`,
      fix: `give a positive ${axis}`,
    });
}
