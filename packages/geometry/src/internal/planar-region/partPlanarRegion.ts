import type {
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRegionCorner } from "./IRegionCorner";
import { combinePlanarRegions } from "./combinePlanarRegions";
import { planarRegionFailure } from "./planarRegionFailure";
import { planarRingCrossingFailure } from "./planarRingCrossingFailure";

/**
 * Give the parts that the rings of a region bound, also where a ring crosses itself or another one.
 *
 * A place belongs to the region where its outer ring winds around it an odd number of times and
 * none of its holes does. A region without a fault is its own only part.
 *
 * @param label Name of the region in the finding.
 * @returns The parts, each ready to triangulate or extrude. Those of a faulty region stand beside
 *   one finding that names its fault, and there are none where it encloses no area.
 */
export function partPlanarRegion(
  region: IAutoMoviePlanarRegion,
  label: string,
  priorFailure?: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError>,
  outAdmitted?: IRegionCorner[][][],
): IAutoMovieResult<IAutoMoviePlanarRegion[], IAutoMovieGeometryError> {
  const failure: ReturnType<typeof planarRegionFailure> =
    priorFailure ?? planarRegionFailure(region, label);
  if (failure === null) return { success: true, value: [region] };
  const value: IAutoMoviePlanarRegion[] =
    combinePlanarRegions([region], [], "union", {
      skipInputAdmission: true,
      outAdmitted,
    }).value ?? [];
  if (value.length === 0)
    return { success: false, value, errors: failure.errors };
  const fault: IAutoMovieGeometryError = failure.errors[0]!;
  // Loops that cancel out in the sum of the area have one all the same, so the crossing is the fault.
  // Skip re-scanning the outer ring when the original admission fault already named its self-crossing.
  const reason: string = fault.reason.includes("crosses itself")
    ? fault.reason
    : planarRingCrossingFailure(region.outer, `${label} outer ring`) ??
      fault.reason;
  return {
    success: false,
    value,
    errors: [
      {
        ...fault,
        reason: `${reason}. What its outer ring goes around an odd number of times, without its holes, is taken`,
        fix: "List the corners of each ring once around, and keep the rings apart.",
      },
    ],
  };
}
