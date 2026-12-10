import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { ISpan } from "./ISpan";

/**
 * The span a speed refusal had and the span it needs, seconds; none for any
 * other refusal.
 */
export function span(error: unknown): ISpan | undefined {
  if (
    !(error instanceof AutoMovieMotionHumanRefusal) ||
    error.kind !== "reach" ||
    error.axis !== "duration" ||
    error.feasible === null ||
    error.feasible === undefined ||
    error.feasible.kind !== "range" ||
    error.feasible.unit !== "s" ||
    error.feasible.minimum === null ||
    !Number.isFinite(error.feasible.minimum) ||
    typeof error.value !== "number" ||
    !Number.isFinite(error.value) ||
    error.value <= 0
  )
    return undefined;
  return {
    group: error.group,
    had: error.value,
    needs: error.feasible.minimum,
  };
}
