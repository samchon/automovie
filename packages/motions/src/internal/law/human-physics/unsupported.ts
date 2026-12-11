import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";


/**
 * Name the requested part when the action cannot balance it on its actual
 * supports.
 */
export function unsupported(
  part: IAutoMovieMotionHumanBalance.Part,
  reason: string,
): never {
  throw createHumanMotionAbort({
    kind: "parameter",
    axis: "balance.by",
    value: part,
    feasible: null,
    reason,
    fix: "choose a supported balancing part or omit balance",
  });
}
