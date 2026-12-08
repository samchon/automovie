import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";

export function mergePhysicalDisturbanceResponse(
  stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
  swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  hull: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot {
  if (stance.length === 1) return stance[0]!;
  const origin: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = toPhysicalSupportSpanContactsWorld(
    planarPolygonCentroid(hull),
  );
  const frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame = {
    origin,
    forward: swing.frame.forward,
  };
  const local: (
    point: AutoMovieEnginePhysicalPlanarPolygon.ILocalPoint,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(frame);
  const lateral: number = local(swing.frame.origin).y;
  return {
    bone: stance
      .map(
        (
          foot: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
        ): string => foot.bone,
      )
      .join("+"),
    side: lateral > 0 ? "right" : "left",
    frame,
    polygon: planarPolygonHull(
      hull.map(
        (p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
          local(toPhysicalSupportSpanContactsWorld(p)),
      ),
    ),
  };
}
