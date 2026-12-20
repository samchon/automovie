import { bind as internalBind } from "../internal/loft/engineLoftSectionSource/bind";
import { endpoint as internalEndpoint } from "../internal/loft/engineLoftSectionSource/endpoint";
import { regular as internalRegular } from "../internal/loft/engineLoftSectionSource/regular";
import { validate as internalValidate } from "../internal/loft/engineLoftSectionSource/validate";

/** Shared loft section source operations. */
export namespace AutoMovieGeometryLoftSectionSourceOperations {
  export const bind = internalBind;
  export const endpoint = internalEndpoint;
  export const regular = internalRegular;
  export const validate = internalValidate;
}
