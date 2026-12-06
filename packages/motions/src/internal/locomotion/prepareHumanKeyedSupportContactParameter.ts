import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * A refusal of a keyed support contact's parameter.
 * Parameter axis: The parameter refused.
 * Parameter value: Its value.
 * Parameter reason: Why it is refused.
 * Parameter fix: How the author fixes it.
 * Returns: The refusal.
 */
export function prepareHumanKeyedSupportContactParameter(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}
