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
  const { axis, value, reason, fix, feasible }: ILeggedRefusal = result;
  return {
    success: false,
    value: null,
    errors: [
      toHumanMotionError(new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        act,
        ...(entity === undefined ? {} : { performer: entity }),
        axis,
        value,
        reason,
        fix,
        feasible,
      })),
    ],
  };
}
