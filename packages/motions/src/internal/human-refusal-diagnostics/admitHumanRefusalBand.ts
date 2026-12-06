import type { IAutoMovieMotionHumanRefusalRange } from "@automovie/interface";

import type { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { createHumanRangeRefusal } from "./createHumanRangeRefusal";

/** Apply each endpoint's inclusion and report unbounded ends as null. */
export function admitHumanRefusalBand(
  axis: string,
  value: number,
  minimum: number,
  maximum: number,
  unit: string,
  open: IAutoMovieMotionHumanRefusalRange["open"],
  Refusal: typeof AutoMovieMotionHumanRefusal,
): number {
  const low: boolean =
    open === "minimum" || open === "both"
      ? value > minimum
      : value >= minimum;
  const high: boolean =
    open === "maximum" || open === "both"
      ? value < maximum
      : value <= maximum;
  if (low && high) return value;
  throw createHumanRangeRefusal(
    axis,
    value,
    {
      kind: "range",
      minimum: minimum === -Infinity ? null : minimum,
      maximum: maximum === Infinity ? null : maximum,
      unit,
      ...(open === undefined ? {} : { open }),
    },
    Refusal,
  );
}
