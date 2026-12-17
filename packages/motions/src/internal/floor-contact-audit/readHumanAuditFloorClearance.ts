import type { IAutoMovieVector3 } from "@automovie/interface";

import type { HumanAuditFloor } from "./HumanAuditFloor";

/** At a seam a point is below the floor only when it is below every candidate. */
export function readHumanAuditFloorClearance(
  floor: HumanAuditFloor,
  point: IAutoMovieVector3,
): number {
  if (typeof floor === "number") return point.y - floor;
  let clearance: number = -Infinity;
  for (const surface of floor)
    clearance = Math.max(
      clearance,
      typeof surface === "number" ? point.y - surface : surface.clearance(point),
    );
  return clearance;
}
