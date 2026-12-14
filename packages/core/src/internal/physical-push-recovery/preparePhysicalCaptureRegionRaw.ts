import type { AutoMovieCorePhysicalOneStepCaptureRegion } from "../../physics/AutoMovieCorePhysicalOneStepCaptureRegion";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/AutoMovieCorePhysicalPlanarPolygon";
import { preparePhysicalCaptureRegionRawAt } from "./preparePhysicalCaptureRegionRawAt";

export function preparePhysicalCaptureRegionRaw(
  range: number,
): (
  foot: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
) => (
  input: AutoMovieCorePhysicalOneStepCaptureRegion.IInput,
) => AutoMovieCorePhysicalPlanarPolygon.IPoint[] | undefined {
  const prepareFoot = preparePhysicalCaptureRegionRawAt(range);
  return (foot) => {
    const at = prepareFoot(foot);
    return ({ capture, omega, remaining }) => at({ capture, omega })(remaining);
  };
}
