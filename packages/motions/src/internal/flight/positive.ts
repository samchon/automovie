import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuse a value that is not positive.
 */
export function positive(axis: string, value: number, unit: string): void {
  if (value <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit,
        open: "minimum",
      },
      reason: `the flight's ${axis} must be positive`,
      fix: `give a positive ${axis}`,
    });
}
