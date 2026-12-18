import type { IAutoMovieVector3 } from "@automovie/interface";

import { refuseMotion } from "../../diagnostics/refuseMotion";

/** Refuse a seat release that has no descending flight to the world floor. */
export function refuseSeatedLeapNoFlight(
  height: number, filmTime: number, point: IAutoMovieVector3,
): ReturnType<typeof refuseMotion> {
  return refuseMotion({
    kind: "reach",
    axis: "seat",
    value: height,
    reason: "the seat release does not produce a descending flight to the world floor",
    fix: "stage the seated root above its touchdown height or give it an upward push from the floor",
  }, filmTime, point);
}
