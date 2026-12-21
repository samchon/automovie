import { cosineEase as internalCosineEase } from "../internal/unit-step/cosineEase";
import { cosineEaseRate as internalCosineEaseRate } from "../internal/unit-step/cosineEaseRate";
import { smoothRamp as internalSmoothRamp } from "../internal/unit-step/smoothRamp";
import { smootherstep as internalSmootherstep } from "../internal/unit-step/smootherstep";
import { smootherstepAcceleration as internalSmootherstepAcceleration } from "../internal/unit-step/smootherstepAcceleration";
import { smootherstepRate as internalSmootherstepRate } from "../internal/unit-step/smootherstepRate";
import { smoothstep as internalSmoothstep } from "../internal/unit-step/smoothstep";
import { smoothstepAcceleration as internalSmoothstepAcceleration } from "../internal/unit-step/smoothstepAcceleration";
import { smoothstepRate as internalSmoothstepRate } from "../internal/unit-step/smoothstepRate";

/** Shared unit step and smooth easing operations. */
export namespace AutoMovieGeometryUnitStepOperations {
  /** C1 cosine ease `0.5 * (1 - cos(pi * clamp(u, 0, 1)))`. */
  export const cosineEase = internalCosineEase;
  /** First derivative of {@link cosineEase} on `[0, 1]`. */
  export const cosineEaseRate = internalCosineEaseRate;
  /** C1 cosine ramp from 0 to 1 over `[rampStart, rampStart + rampWidth]`. */
  export const smoothRamp = internalSmoothRamp;
  export const smootherstep = internalSmootherstep;
  export const smootherstepAcceleration = internalSmootherstepAcceleration;
  export const smootherstepRate = internalSmootherstepRate;
  export const smoothstep = internalSmoothstep;
  /** Second derivative `6 - 12 u` of cubic {@link smoothstep} on `[0, 1]`. */
  export const smoothstepAcceleration = internalSmoothstepAcceleration;
  /** First derivative `6 u (1 - u)` of cubic {@link smoothstep} on `[0, 1]`. */
  export const smoothstepRate = internalSmoothstepRate;
}
