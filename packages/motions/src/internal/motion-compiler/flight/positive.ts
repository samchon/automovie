import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/** Admit a positive flight datum or refuse it on its authored axis. */
export function positive(
  axis: string,
  value: number,
  unit: string,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  if (Number.isFinite(value) && value > 0) return { success: true, value };
  return refuseHumanMotion({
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
