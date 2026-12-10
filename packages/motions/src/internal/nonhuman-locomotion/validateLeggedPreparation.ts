import type { IAutoMovieMotionError, IAutoMovieValidation } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { ILeggedRefusal } from "./ILeggedRefusal";

/** Bind a legged law's result to its public data and motion diagnostics. */
export function validateLeggedPreparation<Prepared extends { success: true }, Data>(
  result: Prepared | ILeggedRefusal,
  data: (prepared: Prepared) => Data,
  act: "plan" | "move" | "pose",
  entity?: string,
): IAutoMovieValidation<Data, IAutoMovieMotionError> {
  if (result.success) return { success: true, data: data(result) };
  const { axis, value, reason, fix, feasible }: ILeggedRefusal = result;
  return {
    success: false,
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
