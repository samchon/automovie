import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalOneStepCaptureRegion } from "../../physics/dynamics/AutoMovieCorePhysicalOneStepCaptureRegion";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";
import { physicalCaptureRegionReachable } from "./physicalCaptureRegionReachable";
import { preparePhysicalCaptureRegionRawAt } from "./preparePhysicalCaptureRegionRawAt";

export function preparePhysicalCaptureRegionComputeAt(
  prepared: AutoMovieCorePhysicalOneStepCaptureRegion.IPrepareInput,
): (
  foot: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
) => (
  input: AutoMovieCorePhysicalOneStepCaptureRegion.ICapture,
) => (
  remaining: number,
) => AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  const reachable: AutoMovieCorePhysicalPlanarPolygon.IPoint[] =
    physicalCaptureRegionReachable(
      prepared.support,
      prepared.footWidth,
      prepared.range,
    );
  const intersect = preparePlanarPolygonIntersect(reachable);
  const prepareFoot = preparePhysicalCaptureRegionRawAt(prepared.range);
  return (foot: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[]) => {
    const at = prepareFoot(foot);
    return (input) => {
      const raw = at(input);
      return (remaining) => {
        const region = raw(remaining);
        // 3. Cut the raw region by the support's reachable region (l.220-231).
        return region === undefined ? reachable : intersect(region);
      };
    };
  };
}
