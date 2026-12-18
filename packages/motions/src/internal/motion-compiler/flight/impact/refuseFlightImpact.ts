import type { IAutoMovieVector3 } from "@automovie/interface";

import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";

/** Refuse an impact the prepared method cannot animate, naming its axis. */
export function refuseFlightImpact(
  axis: string,
  value: unknown,
  reason: string,
  filmTime?: number,
  point?: IAutoMovieVector3,
): ReturnType<typeof refuseHumanMotion> {
  return refuseHumanMotion({
    kind: axis === "target" ? "reach" : "parameter",
    axis,
    value,
    reason,
    fix: "author a velocity-only animated launch and a descending two-foot touchdown on a horizontal plane",
  }, filmTime, point);
}
