import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function feetFirstWaterRefusal(kind: "base" | "parameter" | "reach" | "affordance", axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind,
    axis,
    value,
    reason,
    fix: "stage a dry level launch and a direct feet-first shape over a patch that contains its entry and stop",
  });
}
