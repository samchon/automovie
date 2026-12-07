import type { IAutoMovieMotionHumanAuditMeasure } from "@automovie/interface";

import { TIE } from "./TIE";

export function worse(
  value: number,
  t: number,
  worst: IAutoMovieMotionHumanAuditMeasure,
): boolean {
  if (worst.where === "none") return value > worst.value;
  if (value > worst.value + TIE) return true;
  return (
    value >= worst.value - TIE &&
    t < worst.time
  );
}
