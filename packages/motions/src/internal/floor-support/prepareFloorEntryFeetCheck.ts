import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Require both feet to bear before a law whose first phase crouches on them.
 * Parameter reason: The law's explanation of its entry demand.
 * Parameter fix: The law's correction for an unsupported entry.
 * Returns: The check, at whether the left and the right foot are planted in the
 * entry.
 */
export function prepareFloorEntryFeetCheck(
  reason: string,
  fix: string,
): (left: boolean, right: boolean) => void {
  return (left: boolean, right: boolean): void => {
    if (left && right) return;
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: "not on both feet",
      feasible: { kind: "alternatives", values: ["standing"] },
      reason,
      fix,
    });
  };
}
