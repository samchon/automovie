import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Refuse a group contact on its declaration axis. */
export function refuseHumanGroupContact(
  axis: string,
  value: unknown,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage each performer on a certifiable path with clear bodies and coincident sites through its contact windows",
  });
}
