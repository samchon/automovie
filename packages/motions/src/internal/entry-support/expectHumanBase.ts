import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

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

/** Commands that establish each supported entry base. */
const ENTERED_BY: readonly {
  kind: "standing" | "seated" | "kneeling" | "lying";
  by: string;
}[] = [
  { kind: "standing", by: "a stand or a rise" },
  { kind: "seated", by: "a sit" },
  { kind: "kneeling", by: "a kneel" },
  { kind: "lying", by: "a lie down" },
];
