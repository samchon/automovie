import type { IAutoMovieLoftSectionConnectSpanMixed, IAutoMovieLoftSectionLegacy } from "@automovie/interface";
import { AutoMovieEngineLoftSectionLegacy } from "../../../geometry/AutoMovieEngineLoftSectionLegacy";

/**
 * Prepare the basis law's quadratic station extension over a receiving span.
 */
export function extension(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
  order: 0 | 2,
): IAutoMovieLoftSectionLegacy.IPrepared {
  const endpoint: IAutoMovieLoftSectionConnectSpanMixed["basis"] = span.basis;
  if (endpoint.kind !== "endpoint" || endpoint.field.kind !== "basis")
    throw new Error("The mixed extension has no actual basis endpoint2.");
  return AutoMovieEngineLoftSectionLegacy.extend(
    endpoint.field.rows,
    endpoint.field.order,
    station - endpoint.binding.station,
    order,
  );
}
