import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalDisturbancePlacement } from "../../physics/AutoMovieEnginePhysicalDisturbancePlacement";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { followPhysicalDisturbanceFollow } from "./followPhysicalDisturbanceFollow";
import { mergePhysicalDisturbanceResponse } from "./mergePhysicalDisturbanceResponse";
import { PHYSICAL_DISTURBANCE_FORM_ZULU } from "./PHYSICAL_DISTURBANCE_FORM_ZULU";
import type { PhysicalDisturbanceBranchesFoot } from "./PhysicalDisturbanceBranchesFoot";
import { preparePhysicalDisturbanceFollowSwing } from "./preparePhysicalDisturbanceFollowSwing";
import { preparePhysicalDisturbancePlacementPlace } from "./preparePhysicalDisturbancePlacementPlace";
import { preparePhysicalDisturbancePlacementPlan } from "./preparePhysicalDisturbancePlacementPlan";
import { preparePhysicalDisturbancePlacementReachable } from "./preparePhysicalDisturbancePlacementReachable";
import { preparePhysicalDisturbanceResponseSupport } from "./preparePhysicalDisturbanceResponseSupport";
import { segmentedPhysicalDisturbanceForm } from "./segmentedPhysicalDisturbanceForm";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import { withPhysicalDisturbanceResponseReference } from "./withPhysicalDisturbanceResponseReference";
import { physicalPushRecoveryFall } from "../physical-push-recovery/physicalPushRecoveryFall";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";

export function triggerPhysicalDisturbanceBranches(
  scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
  const { t } = scope;
  const limb: number = scope.trigger!.swing;
  const swing: PhysicalDisturbanceBranchesFoot = scope.placed[limb]!;
  const planted: number[] = scope.contacts[
    scope.contacts.length - 1
  ]!.feet.filter((place: number): boolean => place !== limb);
  const stance: PhysicalDisturbanceBranchesFoot[] = planted.map(
    (place: number): PhysicalDisturbanceBranchesFoot => scope.placed[place]!,
  );
  const geometry = preparePhysicalDisturbanceResponseSupport(
    stance,
    scope.omega,
  );
  const support: PhysicalDisturbanceBranchesFoot = mergePhysicalDisturbanceResponse(
    stance,
    swing,
    geometry.polygon,
  );
  const falling: AutoMovieEnginePhysicalDisturbanceResponse.IResponse = {
    ...scope,
    recovery: physicalPushRecoveryFall(scope.recovery),
  };
  const reach = preparePhysicalDisturbancePlacementReachable(
    falling,
    swing,
    geometry.polygon,
  );
  const reachable = reach(falling.state);
  const placedAt: AutoMovieEnginePhysicalDisturbancePlacement.IPlaceResult =
    preparePhysicalDisturbancePlacementPlace(
      falling,
      swing,
      geometry.polygon,
      reachable,
    )(
      swing.frame.origin,
      PHYSICAL_DISTURBANCE_FORM_ZULU.swingTime,
    );
  const { recovery } = placedAt;

  // No capturable step: the response ends in a fall, which the physics
  // takes from here with the fall's contacts.
  if (!placedAt.viable)
    return {
      ...falling,
      recovery,
      branches: [
        ...falling.branches,
        { kind: "fall", time: t, bone: swing.bone },
      ],
      fallen: t,
    };

  // The swing sped up to the time the capture region prefers, no shorter
  // than a recovery's minimum (`WalkingSingleSupportState
  // .requestSwingSpeedUpIfNeeded` l.364-381, `hasMinimumTimePassed`
  // l.405-414).
  const duration: number =
    placedAt.preferred > 0
      ? Math.max(
          PHYSICAL_DISTURBANCE_FORM_ZULU.minimumSwingTime,
          Math.min(
            PHYSICAL_DISTURBANCE_FORM_ZULU.swingTime,
            placedAt.preferred,
          ),
        )
      : PHYSICAL_DISTURBANCE_FORM_ZULU.swingTime;
  // The footstep under the response's own capture point at touchdown:
  // the single-support response laid once toward the projected footstep
  // gives the capture point at its end, xi(T), and the footstep is that
  // point projected into the region, the swing foot's place the
  // capture point reaches, as the reference checks the footstep against
  // the capture point through the swing (`WalkingSingleSupportState`
  // l.136-163); the plan is laid again toward it.
  const region: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
    duration === placedAt.preferred ? placedAt.region : reachable(duration);
  const plan: (
    target: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    duration: number,
  ) => AutoMovieEnginePhysicalIcpPlanner.ISinglePlan =
    preparePhysicalDisturbancePlacementPlan(
      scope,
      support,
      swing,
    );
  const trial: AutoMovieEnginePhysicalDisturbanceForm.IState =
    followPhysicalDisturbanceFollow({
      phase: "single",
      reference: segmentedPhysicalDisturbanceForm(
        t,
        plan(placedAt.target, duration),
      ),
      support: geometry.polygon,
      start: t,
      end: t + duration,
      xi: scope.state.xi,
      c: scope.state.c,
      omega: scope.omega,
    }).state;
  // The sole's outline is placed to contain xi(T), as the footstep
  // adjustor places the foot's outline rather than its point
  // (`AutoMovieEnginePhysicalFootstepAdjustor`): the endpoints whose sole holds xi(T)
  // are xi(T) less the sole's outline about its endpoint, and the
  // footstep is the one of them in the region nearest the sole centred
  // on xi(T); with none in the region, xi(T)'s projection into it.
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
  const centred: AutoMovieEnginePhysicalPlanarPolygon.IPoint = toPhysicalSupportSpanContactsLocal(
    addPhysicalDisturbanceForm(
      trial.xi,
      facing(
        planarPolygonCentroid(
          planarPolygonHull(swing.polygon),
        ),
      ),
      -1,
    ),
  );
  const both: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
    region.length >= 3
      ? preparePlanarPolygonIntersect(holding)(region)
      : [];
  const under: AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
    both.length >= 3
      ? toPhysicalSupportSpanContactsWorld(
          preparePlanarPolygonProject(both)(centred),
        )
      : region.length >= 3
        ? toPhysicalSupportSpanContactsWorld(
            preparePlanarPolygonProject(region)(
              toPhysicalSupportSpanContactsLocal(trial.xi),
            ),
          )
        : placedAt.target;
  const flight = preparePhysicalDisturbanceFollowSwing({
    limb,
    start: t,
    end: t + duration,
    from: { position: swing.frame.origin, velocity: { x: 0, z: 0 } },
    to: under,
  });
  const step: AutoMovieEnginePhysicalDisturbanceResponse.IStep = {
    support,
    stance,
    flight,
    planted,
    swing,
    limb,
    target: under,
    touchdown: flight.end,
    plan: plan(under, duration),
    planAt: plan,
    reachable: reach,
    viable: placedAt.viable,
  };
  return {
    ...withPhysicalDisturbanceResponseReference(
      { ...falling, support: geometry },
      segmentedPhysicalDisturbanceForm(t, step.plan),
    ),
    recovery,
    step,
    footstep: {
      bone: swing.bone,
      position: under,
      viable: placedAt.viable,
    },
    swings: [...falling.swings, flight],
    contacts: [
      ...falling.contacts,
      { start: t, feet: planted, outlines: geometry.outlines },
    ],
    branches: [
      ...falling.branches,
      { kind: "trigger", time: t, bone: swing.bone },
    ],
    mode: "single",
    trigger: undefined,
    outside: undefined,
    hold: undefined,
    standingEnd: undefined,
  };
}
