
import { extend } from "../engineLoftSectionBasis/extend";
import type { ILoftSectionBasis } from "../engineLoftSectionBasis/ILoftSectionBasis";
import type {
  IAutoMovieLoftSectionConnectSpanMixed,
} from "../../../geometry/loft/IAutoMovieLoftSectionConnectSpanMixed";

/**
 * Prepare the basis law's quadratic station extension over a receiving span.
 */
export function extension(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
  order: 0 | 2,
): ILoftSectionBasis.IPrepared {
  const endpoint: IAutoMovieLoftSectionConnectSpanMixed["basis"] = span.basis;
  if (endpoint.kind !== "endpoint" || endpoint.field.kind !== "basis")
    throw new Error("The mixed extension has no actual basis endpoint2.");
  return extend(
    endpoint.field.rows,
    endpoint.field.order,
    station - endpoint.binding.station,
    order,
  );
}
