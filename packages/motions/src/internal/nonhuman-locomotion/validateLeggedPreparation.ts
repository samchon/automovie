import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { ILeggedRefusal } from "./ILeggedRefusal";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Bind a legged law's result to its public data and motion diagnostics. */
export function validateLeggedPreparation<Prepared extends { success: true }, Data>(
  result: Prepared | ILeggedRefusal,
  valueOf: (prepared: Prepared) => Data,
  act: "plan" | "move" | "pose",
  entity?: string,
): IAutoMovieResult<Data, IAutoMovieMotionError, null> {
  if (result.success) return { success: true, value: valueOf(result) };
  const { axis, value, reason, fix, feasible, findings }: ILeggedRefusal = result;
  const setting = {
    kind: "parameter" as const,
    act,
    ...(entity === undefined ? {} : { performer: entity }),
    axis,
  };
  const errors = findings === undefined || findings.length === 0
    ? [toHumanMotionError(createHumanMotionAbort({ ...setting, value, reason, fix, feasible }))]
    : findings.map((error): IAutoMovieMotionError => {
        const motion = toHumanMotionError(createHumanMotionAbort({
          ...setting,
          source: error,
          value: error.value,
          reason: error.reason,
          fix: error.fix,
          feasible: error.feasible,
        }));
        return { ...motion, expected: error.expected, location: { ...motion.location, ...error.location } };
      });
  return { success: false, value: null, errors };
}
