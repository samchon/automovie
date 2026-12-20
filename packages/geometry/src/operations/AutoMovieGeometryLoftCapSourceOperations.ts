import { at as internalAt } from "../internal/loft/engineLoftCapSource/at";
import { check as internalCheck } from "../internal/loft/engineLoftCapSource/check";
import { retain as internalRetain } from "../internal/loft/engineLoftCapSource/retain";

/** Shared loft cap source operations. */
export namespace AutoMovieGeometryLoftCapSourceOperations {
  export const at = internalAt;
  export const check = internalCheck;
  export const retain = internalRetain;
}
