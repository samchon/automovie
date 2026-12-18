import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalSupportSpanContacts } from "../../physics/contact/AutoMovieCorePhysicalSupportSpanContacts";
import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceResponse";
import { PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS } from "../physical-push-recovery/PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS";
import { physicalCaptureRegionReachable } from "../physical-push-recovery/physicalCaptureRegionReachable";
import { preparePhysicalSupportSpanContactsCaptureRegionAt } from "../physical-support/preparePhysicalSupportSpanContactsCaptureRegionAt";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";

export function preparePhysicalDisturbancePlacementReachable(
  scope: Pick<AutoMovieCorePhysicalDisturbanceResponse.IResponse, "input" | "omega">,
  swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  stance: readonly AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] = [],
): (state: AutoMovieCorePhysicalDisturbanceForm.IState) =>
  (remaining: number) => AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  const reach: AutoMovieCorePhysicalSupportSpanContacts.IReachAt<
    AutoMovieCorePhysicalDisturbanceForm.IState
  >[] = [
    {
      center: toPhysicalSupportSpanContactsLocal(swing.frame.origin),
      radius: scope.input.maximumStep,
    },
  ];
  const { leg } = swing;
  if (leg !== undefined && leg.length > leg.height)
    reach.push({
      center: ({ c }) => toPhysicalSupportSpanContactsLocal(
        addPhysicalDisturbanceForm(c, leg.hip),
      ),
      radius: Math.sqrt(
        leg.length * leg.length - leg.height * leg.height,
      ),
    });
  const capture = preparePhysicalSupportSpanContactsCaptureRegionAt(
    support,
    scope.omega,
    reach,
  );
  // On one sole of two the step also keeps to the sole's reachable fan, the
  // half plane on the swing side half the sole's width off its centre line
  // (`OneStepCaptureRegionCalculator` l.102-121, l.220-228), so no step
  // lands across the sole. The fan's radius holds the whole disc above, so
  // it takes no reach away.
  const sole: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot | undefined =
    scope.input.feet.length === 2 && stance.length === 1
      ? stance[0]
      : undefined;
  const fan:
    | ((
        region: AutoMovieCorePhysicalPlanarPolygon.IPoint[],
      ) => AutoMovieCorePhysicalPlanarPolygon.IPoint[])
    | undefined =
    sole === undefined
      ? undefined
      : preparePlanarPolygonIntersect(
          reachableFanOf(
            sole,
            scope.input.maximumStep +
              Math.hypot(
                swing.frame.origin.x - sole.frame.origin.x,
                swing.frame.origin.z - sole.frame.origin.z,
              ),
          ),
        );
  return (state) => {
    const at = capture(toPhysicalSupportSpanContactsLocal(state.xi), state);
    return (remaining) => {
      const region: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = at(remaining);
      return fan === undefined || region.length === 0 ? region : fan(region);
    };
  };
}

/**
 * A sole's reachable fan in the world-aligned frame: the half disc on its
 * swing side, kept half the sole's width off its centre line
 * (`OneStepCaptureRegionCalculator` l.102-121), its chords outside `range`.
 */
function reachableFanOf(
  sole: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  range: number,
): AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  const across: number[] = sole.polygon.map(({ y }) => y);
  const width: number = Math.max(...across) - Math.min(...across);
  const world = preparePlanarPolygonWorld(sole.frame);
  // The fan's vertices are PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS
  // - 1 on its arc, so a chord's midpoint lies cos(half the step) inside it.
  const half: number =
    Math.PI / (2 * (PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS - 2));
  return planarPolygonHull(
    physicalCaptureRegionReachable(
      sole.side,
      width,
      range / Math.cos(half),
    ).map((point) => toPhysicalSupportSpanContactsLocal(world(point))),
  );
}
