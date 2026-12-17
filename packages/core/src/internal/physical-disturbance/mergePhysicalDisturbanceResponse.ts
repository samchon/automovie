import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";

export function mergePhysicalDisturbanceResponse(
  stance: readonly AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
  swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  hull: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
): AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot {
  if (stance.length === 1) return stance[0]!;
  const origin: AutoMovieCorePhysicalIcpPlannerTools.IFloor = toPhysicalSupportSpanContactsWorld(
    planarPolygonCentroid(hull),
  );
  const frame: AutoMovieCorePhysicalPlanarPolygon.IFrame = {
    origin,
    forward: swing.frame.forward,
  };
  const local: (
    point: AutoMovieCorePhysicalPlanarPolygon.ILocalPoint,
  ) => AutoMovieCorePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(frame);
  const lateral: number = local(swing.frame.origin).y;
  return {
    bone: stance
      .map(
        (
          foot: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
        ): string => foot.bone,
      )
      .join("+"),
    side: lateral > 0 ? "right" : "left",
    frame,
    polygon: planarPolygonHull(
      hull.map(
        (
          p: AutoMovieCorePhysicalPlanarPolygon.IPoint,
        ): AutoMovieCorePhysicalPlanarPolygon.IPoint =>
          local(toPhysicalSupportSpanContactsWorld(p)),
      ),
    ),
  };
}
