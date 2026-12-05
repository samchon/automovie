
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Reject incomplete authorship or a geometric fit that the wearer cannot
 * take.
 */
export function createWardrobeRefusal(
  axis: string,
  value: unknown,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind:
      axis === "opening"
        ? "affordance"
        : axis === "reach"
          ? "reach"
          : axis === "base"
            ? "base"
            : "parameter",
    axis,
    value,
    feasible: null,
    reason,
    fix: "use a correctly sized stage wearable with reachable contacts for this body",
  });
}
