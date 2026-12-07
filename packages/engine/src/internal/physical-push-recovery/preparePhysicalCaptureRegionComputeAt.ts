import type { AutoMovieEnginePhysicalOneStepCaptureRegion } from "../../physics/AutoMovieEnginePhysicalOneStepCaptureRegion";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";
import { physicalCaptureRegionReachable } from "./physicalCaptureRegionReachable";
import { preparePhysicalCaptureRegionRawAt } from "./preparePhysicalCaptureRegionRawAt";

export function preparePhysicalCaptureRegionComputeAt(
  prepared: AutoMovieEnginePhysicalOneStepCaptureRegion.IPrepareInput,
): (
  foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
) => (input: AutoMovieEnginePhysicalOneStepCaptureRegion.ICapture) => (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  const reachable: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
    physicalCaptureRegionReachable(
      prepared.support,
      prepared.footWidth,
      prepared.range,
    );
  const intersect = preparePlanarPolygonIntersect(
    reachable,
  );
  const prepareFoot = preparePhysicalCaptureRegionRawAt(prepared.range);
  return (foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[]) => {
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
