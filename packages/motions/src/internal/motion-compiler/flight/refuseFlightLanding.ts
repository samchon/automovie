import type { IAutoMovieVector3 } from "@automovie/interface";

import { refuseMotion } from "../diagnostics/refuseMotion";

/** Refuse an unsupported or unreachable flight landing on its authored axis. */
export function refuseFlightLanding(
  axis: string,
  value: unknown,
  reason: string,
  filmTime?: number,
  point?: IAutoMovieVector3,
): ReturnType<typeof refuseMotion> {
  return refuseMotion({
    kind: axis === "base" ? "base" : "reach",
    axis,
    value,
    reason,
    fix: "stage a keyed approach and a simultaneous landing onto level reachable footprints",
  }, filmTime, point);
}
