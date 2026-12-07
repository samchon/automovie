import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

export function refusal(
  kind: "affordance" | "base" | "parameter" | "reach",
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({ kind, axis, value, reason, fix });
}
