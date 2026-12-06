import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/** Refusal for a helmet removal the staged helmet or wearer cannot admit. */
export function refuse(
  kind: "affordance" | "base" | "participant" | "reach",
  axis: string,
  value: string,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind,
    axis,
    value,
    reason,
    fix: "stage a rigid helmet with two reachable side walls on a still wearer",
  });
}
