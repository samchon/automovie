import type { AutoMovieEnginePhysicalOneStepCaptureRegion } from "../../physics/AutoMovieEnginePhysicalOneStepCaptureRegion";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePhysicalCaptureRegionRawAt } from "./preparePhysicalCaptureRegionRawAt";

export function preparePhysicalCaptureRegionRaw(
  range: number,
): (
  foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
) => (
  input: AutoMovieEnginePhysicalOneStepCaptureRegion.IInput,
) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] | undefined {
  const prepareFoot = preparePhysicalCaptureRegionRawAt(range);
  return (foot) => {
    const at = prepareFoot(foot);
    return ({ capture, omega, remaining }) => at({ capture, omega })(
      remaining,
    );
  };
}
