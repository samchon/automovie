import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { ILeggedRefusal } from "./ILeggedRefusal";

/** Bind a legged law's result to its public data and motion diagnostics. */
export function validateLeggedPreparation<Prepared extends { success: true }, Data>(
  result: Prepared | ILeggedRefusal,
  valueOf: (prepared: Prepared) => Data,
  act: "plan" | "move" | "pose",
  entity?: string,
):
  | IAutoMovieResult.ISuccess<Data, IAutoMovieMotionError>
  | IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  if (result.success) return { success: true, value: valueOf(result) };
  const { axis, value, reason, fix, feasible, findings }: ILeggedRefusal = result;
  const setting = {
    kind: "parameter" as const,
    act,
    ...(entity === undefined ? {} : { performer: entity }),
    axis,
  };
  const errors = findings === undefined || findings.length === 0
    ? [toHumanMotionError(new AutoMovieMotionHumanRefusal({ ...setting, value, reason, fix, feasible }))]
    : findings.map((error): IAutoMovieMotionError => {
        const motion = toHumanMotionError(new AutoMovieMotionHumanRefusal({
          ...setting,
          value: error.value,
          reason: error.reason,
          fix: error.fix,
          feasible: error.feasible,
        }));
        return { ...motion, expected: error.expected, location: { ...motion.location, ...error.location } };
      });
  return { success: false, value: null, errors };
}
