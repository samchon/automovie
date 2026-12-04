import { IAutoMovieVector3 } from "@automovie/interface";

import { AXES } from "../../validation/internal/AXES";
import type { ISweepSample } from "./ISweepSample";

/*
 * Recover a candidate fraction from the widest represented component.
 */
export function along(segment: ISweepSample["first"], point: IAutoMovieVector3): number {
  let width: number = 0;
  let chosen: keyof IAutoMovieVector3 = "x";
  for (const axis of AXES) {
    const span: number = segment[1].value[axis] - segment[0].value[axis];
    if (Math.abs(span) > Math.abs(width)) {
      width = span;
      chosen = axis;
    }
  }
  if (width === 0) return 0;
  const fraction: number = (point[chosen] - segment[0].value[chosen]) / width;
  return Math.max(0, Math.min(1, fraction));
}
