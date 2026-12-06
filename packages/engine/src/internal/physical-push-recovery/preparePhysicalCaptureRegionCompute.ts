import type { AutoMovieEnginePhysicalOneStepCaptureRegion } from "../../physics/AutoMovieEnginePhysicalOneStepCaptureRegion";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePhysicalCaptureRegionComputeAt } from "./preparePhysicalCaptureRegionComputeAt";

export function preparePhysicalCaptureRegionCompute(
  prepared: AutoMovieEnginePhysicalOneStepCaptureRegion.IPrepareInput,
): (
  foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
) => (input: AutoMovieEnginePhysicalOneStepCaptureRegion.IInput) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  const prepareFoot = preparePhysicalCaptureRegionComputeAt(prepared);
  return (foot) => {
    const at = prepareFoot(foot);
    return ({ capture, omega, remaining }) => at({ capture, omega })(
      remaining,
    );
  };
}
