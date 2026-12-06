import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/** Refusal for a worn shell the over-head route cannot carry. */
export function refuseWear(value: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "wear",
    value,
    reason,
    fix: "use a held rigid shell with a compatible wear socket and both side walls",
  });
}
