import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Require one of the authored bases at entry. */
export function requireHumanEntryBase(
  context: IAutoMovieMotionHumanActionContext,
  kinds: readonly IAutoMovieMotionHumanBase.Kind[],
): IAutoMovieMotionHumanBase {
  const entered: IAutoMovieMotionHumanBase = context.entry.base;
  if (kinds.includes(entered.kind)) return entered;
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "base",
    value: entered.kind,
    feasible: { kind: "alternatives", values: kinds },
    reason: `the act starts ${kinds.join(" or ")}, and the body enters it ${entered.kind}`,
    fix: `end the preceding action ${kinds.join(" or ")}`,
  });
}
