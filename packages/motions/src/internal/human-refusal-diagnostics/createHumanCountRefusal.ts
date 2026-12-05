import type { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { createHumanRangeRefusal } from "./createHumanRangeRefusal";

/** Describe a rejected count as an integer range with no upper bound. */
export function createHumanCountRefusal(
  axis: string,
  value: number,
  minimum: number,
  Refusal: typeof AutoMovieMotionHumanRefusal,
): AutoMovieMotionHumanRefusal {
  return createHumanRangeRefusal(
    axis,
    value,
    {
      kind: "range",
      minimum,
      maximum: null,
      unit: "",
      whole: true,
    },
    Refusal,
  );
}
