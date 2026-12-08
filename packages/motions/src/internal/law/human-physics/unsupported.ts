import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Name the requested part when the action cannot balance it on its actual
 * supports.
 */
export function unsupported(
  part: IAutoMovieMotionHumanBalance.Part,
  reason: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "balance.by",
    value: part,
    feasible: null,
    reason,
    fix: "choose a supported balancing part or omit balance",
  });
}
