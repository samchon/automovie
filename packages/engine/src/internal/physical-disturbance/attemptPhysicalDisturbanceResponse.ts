import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalFootstepAdjustor } from "../../physics/AutoMovieEnginePhysicalFootstepAdjustor";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { followPhysicalDisturbanceFollow } from "./followPhysicalDisturbanceFollow";
import { mergePhysicalDisturbanceResponse } from "./mergePhysicalDisturbanceResponse";
import { outlinePhysicalDisturbanceForm } from "./outlinePhysicalDisturbanceForm";
import { PHYSICAL_DISTURBANCE_FORM_ZULU } from "./PHYSICAL_DISTURBANCE_FORM_ZULU";
import { preferredPhysicalDisturbancePlacement } from "./preferredPhysicalDisturbancePlacement";
import { preparePhysicalDisturbancePlacementPlan } from "./preparePhysicalDisturbancePlacementPlan";
import { preparePhysicalDisturbancePlacementReachable } from "./preparePhysicalDisturbancePlacementReachable";
import { segmentedPhysicalDisturbanceForm } from "./segmentedPhysicalDisturbanceForm";
import { supportPhysicalDisturbanceResponseOf } from "./supportPhysicalDisturbanceResponseOf";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import { preparePhysicalFootstepAdjustorAdjust } from "../physical-push-recovery/preparePhysicalFootstepAdjustorAdjust";

export function attemptPhysicalDisturbanceResponse(
  scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  stance: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
  swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
): AutoMovieEnginePhysicalDisturbanceResponse.IAttemptResult {
  const support = supportPhysicalDisturbanceResponseOf(stance);
  const reachable: (
    remaining: number,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
    preparePhysicalDisturbancePlacementReachable(
      scope,
      swing,
      support,
    )(scope.state);
  const preferred = preferredPhysicalDisturbancePlacement(
    reachable,
    PHYSICAL_DISTURBANCE_FORM_ZULU.swingTime,
    scope.swingTimes,
  );
  if (preferred.time <= 0) return { holds: false, capturable: false };
  const duration: number = Math.max(
    PHYSICAL_DISTURBANCE_FORM_ZULU.minimumSwingTime,
    Math.min(
      PHYSICAL_DISTURBANCE_FORM_ZULU.swingTime,
      preferred.time,
    ),
  );
  const region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
    duration === preferred.time && preferred.region !== undefined
      ? preferred.region
      : reachable(duration);
  if (region.length < 3) return { holds: false, capturable: true };
  const projected: AutoMovieEnginePhysicalFootstepAdjustor.IResult =
    preparePhysicalFootstepAdjustorAdjust({
      support: planarPolygonCentroid(support),
      region,
    })({
      position: toPhysicalSupportSpanContactsLocal(swing.frame.origin),
      outline: planarPolygonHull(outlinePhysicalDisturbanceForm(swing).map(toPhysicalSupportSpanContactsLocal)),
    });
  const trial: AutoMovieEnginePhysicalDisturbanceForm.IState =
    followPhysicalDisturbanceFollow({
      phase: "single",
      reference: segmentedPhysicalDisturbanceForm(
        scope.t,
        preparePhysicalDisturbancePlacementPlan(
          scope,
          mergePhysicalDisturbanceResponse(stance, swing, support),
          swing,
        )(
          toPhysicalSupportSpanContactsWorld(projected.position),
          duration,
        ),
      ),
      support,
      start: scope.t,
      end: scope.t + duration,
      xi: scope.state.xi,
      c: scope.state.c,
      omega: scope.omega,
    }).state;
  const facing: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld({
      origin: { x: 0, z: 0 },
      forward: swing.frame.forward,
    });
  const holding: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
    swing.polygon.map(
      (v: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
        toPhysicalSupportSpanContactsLocal(
          addPhysicalDisturbanceForm(trial.xi, facing(v), -1),
        ),
    ),
  );
  return {
    holds: preparePlanarPolygonIntersect(holding)(region).length >= 3,
    capturable: true,
  };
}
