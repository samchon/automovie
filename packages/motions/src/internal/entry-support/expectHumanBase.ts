import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ENTERED_BY } from "./expectHumanBase-operations/ENTERED_BY";

/** Require the entry base declared at the start of the occurrence. */
export function expectHumanBase(
context: IAutoMovieMotionHumanActionContext,
kind: "standing" | "seated" | "kneeling" | "lying",
): void {
  const entered: IAutoMovieMotionHumanBase.Kind = context.entry.base.kind;
  if (entered === kind) return;
  throw new AutoMovieMotionHumanRefusal({
  kind: "base",
  axis: "base",
  value: entered,
  feasible: { kind: "alternatives", values: [kind] },
  reason: `the act needs a ${kind} base, but the body was entered ${entered}`,
  fix: `perform ${ENTERED_BY.find((entry): boolean => entry.kind === kind)!.by} before this act, or build the act on AutoMovieMotionHumanBase.entered`,
});
}
