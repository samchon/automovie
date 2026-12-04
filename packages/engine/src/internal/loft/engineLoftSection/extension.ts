import type { IAutoMovieLoftSectionConnectSpanMixed, IAutoMovieLoftSectionLegacy } from "@automovie/interface";
import { AutoMovieEngineLoftSectionLegacy } from "../../../geometry/AutoMovieEngineLoftSectionLegacy";

/*
 * Define the complete legacy field on the receiving span, not beyond its host.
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
