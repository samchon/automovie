import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";

export function unavailable(reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "rise",
    value: true,
    reason,
    fix: "enter a stationary reverse-lunge half kneel with free hands and the requested knee bearing",
  });
}
