import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ITimingReach } from "./ITimingReach";

/** Factor of time after which a share of a limit is 1. */
export function scaleSeconds(
  { by, ratio }: Pick<ITimingReach, "by" | "ratio">,
): number {
  if (by === "speed") return ratio;
  return by === "jerk"
    ? AutoMovieGeometryMath.pow(ratio, 1 / 3)
    : Math.sqrt(ratio);
}
