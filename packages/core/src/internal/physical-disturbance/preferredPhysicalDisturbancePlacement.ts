import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalPushRecovery } from "../../physics/dynamics/AutoMovieCorePhysicalPushRecovery";
import { physicalPushRecoverySelectSwingTime } from "../physical-push-recovery/physicalPushRecoverySelectSwingTime";
import { physicalPushRecoverySwingTimes } from "../physical-push-recovery/physicalPushRecoverySwingTimes";
import { planarPolygonArea } from "../planar-polygon/planarPolygonArea";
import { PHYSICAL_DISTURBANCE_FORM_ZULU } from "./PHYSICAL_DISTURBANCE_FORM_ZULU";

export function preferredPhysicalDisturbancePlacement(
  reachable: (
    remaining: number,
  ) => AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  remaining: number,
  swingTimes: readonly number[],
): AutoMovieCorePhysicalPushRecovery.ISwingTime {
  return physicalPushRecoverySelectSwingTime(
    remaining === PHYSICAL_DISTURBANCE_FORM_ZULU.swingTime
      ? swingTimes
      : physicalPushRecoverySwingTimes(
          remaining,
          PHYSICAL_DISTURBANCE_FORM_ZULU.controlDt,
        ),
    reachable,
    (polygon) => planarPolygonArea(polygon) > 0,
  );
}
