import type { IAutoMovieRealizeConvexSupportLoft } from "@automovie/interface";

/** Tell whether the support-loft controls lie in their supported domains. */
export function isValidControls(
  controls: IAutoMovieRealizeConvexSupportLoft.IControls,
): boolean {
  return (
    controls.tolerance > 0 &&
    (controls.minimumDirectionSine === undefined ||
      (controls.minimumDirectionSine > 0 &&
        controls.minimumDirectionSine < 1)) &&
    controls.maxPlanes > 0 &&
    controls.maxEvents >= 0 &&
    controls.maxCells > 0 &&
    controls.maxVertices > 0
  );
}
