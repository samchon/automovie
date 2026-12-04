import type { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { createHumanRangeRefusal } from "./createHumanRangeRefusal";

/** Distinguish an inclusive floor from a floor outside the admitted range. */
export function admitHumanFloor(
  axis: string,
  value: number,
  minimum: number,
  unit: string,
  open: boolean,
  Refusal: typeof AutoMovieMotionHumanRefusal,
): number {
  if (open ? value > minimum : value >= minimum) return value;
  throw createHumanRangeRefusal(
    axis,
    value,
    {
      kind: "range",
      minimum,
      maximum: null,
      unit,
      ...(open ? { open: "minimum" } : {}),
    },
    Refusal,
  );
}
