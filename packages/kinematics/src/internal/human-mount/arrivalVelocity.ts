import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { DriveStation } from "../human-drive/DriveStation";
import { incomingVelocity } from "../projectile-flight/incomingVelocity";

/**
 * The velocity that a rest has as a foot lands on it.
 *
 * A carrier that knows its rates states it. The rate of a sliding or turning
 * part is the one-sided derivative of the place that it is read at.
 */
export function arrivalVelocity(rest: DriveStation, land: number): Vector | null {
  const last = rest({ filmSecond: land, side: "left" });
  if (!last) return null;
  if (last.velocity) return last.velocity;
  // A one-sided quadratic has truncation O(h^2) and rounding O(epsilon/h).
  const step: number = Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(land));
  const first = rest({ filmSecond: land - 2 * step }), middle = rest({ filmSecond: land - step });
  return first && middle ? incomingVelocity(land - 2 * step, land - step, land,
    first.root.position, middle.root.position, last.root.position) : null;
}
