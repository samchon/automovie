import type { IAutoMovieConstructionLoft, IAutoMovieGeometryError } from "@automovie/interface";

import { frameConstructionViews } from "../solid-construction/frameConstructionViews";

/**
 * Prepare the axis of a loft for the stations of its sections.
 *
 * Its errors and warnings name their places from the loft, as `$input.axis`.
 */
export function frameLoftAxis(
  axis: IAutoMovieConstructionLoft["axis"],
  stations: readonly number[],
): ReturnType<typeof frameConstructionViews> {
  const result: ReturnType<typeof frameConstructionViews> = frameConstructionViews(axis, stations);
  const inLoft = (finding: IAutoMovieGeometryError): IAutoMovieGeometryError => ({
    ...finding,
    path: finding.path.replace("$input", "$input.axis"),
  });
  const warnings = result.warnings && { warnings: result.warnings.map(inLoft) };
  return result.success
    ? { ...result, ...warnings }
    : { ...result, errors: result.errors.map(inLoft), ...warnings };
}
