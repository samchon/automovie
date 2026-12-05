import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { HumanAuditFloor } from "./HumanAuditFloor";

/** Measure the least penetration across the planes' exact shape bounds. */
export function measureHumanAuditFloorPenetration(
  floor: HumanAuditFloor,
  pose: IAutoMovieRigidTransform,
  lowest: (pose: IAutoMovieRigidTransform) => number,
): number {
  if (typeof floor === "number") return floor - lowest(pose);
  let penetration: number = Infinity;
  for (const surface of floor)
    penetration = Math.min(
      penetration,
      typeof surface === "number"
        ? surface - lowest(pose)
        : -lowest(surface.pose(pose)),
    );
  return penetration;
}
