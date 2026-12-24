import { local as internalLocal } from "../internal/surface-frame/engineLoftFrame/local";
import { normal as internalNormal } from "../internal/surface-frame/engineLoftFrame/normal";
import { place as internalPlace } from "../internal/surface-frame/engineLoftFrame/place";
import { actual as internalActual } from "../internal/surface-frame/engineLoftFrameSource/actual";
import { retain as internalRetain } from "../internal/surface-frame/engineLoftFrameSource/retain";
import { validate as internalValidate } from "../internal/surface-frame/engineLoftFrameSource/validate";

/** Shared surface frame operations. */
export namespace AutoMovieGeometrySurfaceFrameOperations {
  export const actual = internalActual;
  export const local = internalLocal;
  export const normal = internalNormal;
  export const place = internalPlace;
  export const retain = internalRetain;
  export const validate = internalValidate;
}
