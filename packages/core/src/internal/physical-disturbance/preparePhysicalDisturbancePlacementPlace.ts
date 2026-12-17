import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalDisturbancePlacement } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbancePlacement";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceResponse";
import type { AutoMovieCorePhysicalFootstepAdjustor } from "../../physics/dynamics/AutoMovieCorePhysicalFootstepAdjustor";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN } from "../physical-push-recovery/PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN";
import { preparePhysicalFootstepAdjustorAdjust } from "../physical-push-recovery/preparePhysicalFootstepAdjustorAdjust";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { outlinePhysicalDisturbanceForm } from "./outlinePhysicalDisturbanceForm";
import { preferredPhysicalDisturbancePlacement } from "./preferredPhysicalDisturbancePlacement";

export function preparePhysicalDisturbancePlacementPlace(
  scope: AutoMovieCorePhysicalDisturbanceResponse.IResponse,
  swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  reachable: (remaining: number) => AutoMovieCorePhysicalPlanarPolygon.IPoint[],
): (
  from: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  remaining: number,
) => AutoMovieCorePhysicalDisturbancePlacement.IPlaceResult {
  const { recovery }: AutoMovieCorePhysicalDisturbanceResponse.IResponse =
    scope;
  const center = planarPolygonCentroid(support);
  return (
    from: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    remaining: number,
  ): AutoMovieCorePhysicalDisturbancePlacement.IPlaceResult => {
    const { time: t, region: candidate } = preferredPhysicalDisturbancePlacement(
      reachable,
      remaining,
      scope.swingTimes,
    );
    const region: AutoMovieCorePhysicalPlanarPolygon.IPoint[] =
      t > 0 ? (candidate ?? reachable(t)) : [];
    const kept: AutoMovieCorePhysicalDisturbancePlacement.IPlaceResult = {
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
    const adjusted: AutoMovieCorePhysicalFootstepAdjustor.IResult =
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
      target: toPhysicalSupportSpanContactsWorld(adjusted.position),
      viable: true,
      adjusted: true,
      preferred: t,
      region,
      recovery: { ...recovery, recovering: true },
    };
  };
}
