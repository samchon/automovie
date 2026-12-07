import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbancePlacement } from "../../physics/AutoMovieEnginePhysicalDisturbancePlacement";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalFootstepAdjustor } from "../../physics/AutoMovieEnginePhysicalFootstepAdjustor";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { outlinePhysicalDisturbanceForm } from "./outlinePhysicalDisturbanceForm";
import { preferredPhysicalDisturbancePlacement } from "./preferredPhysicalDisturbancePlacement";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import { PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN } from "../physical-push-recovery/PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN";
import { preparePhysicalFootstepAdjustorAdjust } from "../physical-push-recovery/preparePhysicalFootstepAdjustorAdjust";

export function preparePhysicalDisturbancePlacementPlace(
  scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  reachable: (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
): (
  from: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  remaining: number,
) => AutoMovieEnginePhysicalDisturbancePlacement.IPlaceResult {
  const { recovery }: AutoMovieEnginePhysicalDisturbanceResponse.IResponse =
    scope;
  const center = planarPolygonCentroid(support);
  return (
    from: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    remaining: number,
  ): AutoMovieEnginePhysicalDisturbancePlacement.IPlaceResult => {
    const { time: t, region: candidate } = preferredPhysicalDisturbancePlacement(
      reachable,
      remaining,
      scope.swingTimes,
    );
    const region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
      t > 0 ? (candidate ?? reachable(t)) : [];
    const kept: AutoMovieEnginePhysicalDisturbancePlacement.IPlaceResult = {
      target: from,
      viable: region.length > 0,
      adjusted: false,
      preferred: t,
      region,
      recovery,
    };
    if (
      region.length === 0 ||
      !recovery.large ||
      recovery.recovering ||
      remaining < PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN
    )
      return kept;
    const adjusted: AutoMovieEnginePhysicalFootstepAdjustor.IResult =
      preparePhysicalFootstepAdjustorAdjust({
        support: center,
        region,
      })({
        position: toPhysicalSupportSpanContactsLocal(from),
        outline: planarPolygonHull(
          outlinePhysicalDisturbanceForm({ ...swing, frame: { ...swing.frame, origin: from } }).map(
            toPhysicalSupportSpanContactsLocal,
          ),
        ),
      });
    if (!adjusted.adjusted) return kept;
    return {
      target: toPhysicalSupportSpanContactsWorld(
        adjusted.position,
      ),
      viable: true,
      adjusted: true,
      preferred: t,
      region,
      recovery: { ...recovery, recovering: true },
    };
  };
}
