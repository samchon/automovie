import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Require room for preparation, transfer, and completion on the authored clock. */
export function admitSeatTransitionTimes(
  first: number,
  second: number,
  end: number,
): void {
  if (0 < first && first < second && second < end) return;
  throw createHumanMotionAbort({
    kind: "parameter",
    axis: "at",
    value: [first, second],
    reason: "both transition instants must be strictly ordered inside the action",
    fix: "leave positive time before, between and after the two instants",
  });
}
