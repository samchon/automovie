import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalOneStepCaptureRegion } from "../../physics/dynamics/AutoMovieCorePhysicalOneStepCaptureRegion";
import { preparePhysicalCaptureRegionComputeAt } from "./preparePhysicalCaptureRegionComputeAt";

export function preparePhysicalCaptureRegionCompute(
  prepared: AutoMovieCorePhysicalOneStepCaptureRegion.IPrepareInput,
): (
  foot: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
) => (
  input: AutoMovieCorePhysicalOneStepCaptureRegion.IInput,
) => AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  const prepareFoot = preparePhysicalCaptureRegionComputeAt(prepared);
  return (foot) => {
    const at = prepareFoot(foot);
    return ({ capture, omega, remaining }) => at({ capture, omega })(remaining);
  };
}
