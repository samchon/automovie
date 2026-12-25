import type { IAutoMovieRealizeConvexSupportLoft } from "@automovie/interface";

/** Tell whether the support-loft controls lie in their supported domains. */
export function isValidControls(
  controls: IAutoMovieRealizeConvexSupportLoft.IControls,
): boolean {
  return (
    Number.isFinite(controls.tolerance) &&
    controls.tolerance > 0 &&
    (controls.minimumDirectionSine === undefined ||
      (Number.isFinite(controls.minimumDirectionSine) &&
        controls.minimumDirectionSine > 0 &&
        controls.minimumDirectionSine < 1)) &&
    Number.isInteger(controls.maxPlanes) &&
    controls.maxPlanes > 0 &&
    Number.isInteger(controls.maxEvents) &&
    controls.maxEvents >= 0 &&
    Number.isInteger(controls.maxCells) &&
    controls.maxCells > 0 &&
    Number.isInteger(controls.maxVertices) &&
    controls.maxVertices > 0
  );
}
