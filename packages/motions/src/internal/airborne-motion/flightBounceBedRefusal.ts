import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function flightBounceBedRefusal(reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "bed",
    value: null,
    reason,
    fix: "name a separately placed movable rigid bed",
  });
}
