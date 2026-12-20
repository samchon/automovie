import { smootherstep as internalSmootherstep } from "../internal/unit-step/smootherstep";
import { smootherstepAcceleration as internalSmootherstepAcceleration } from "../internal/unit-step/smootherstepAcceleration";
import { smootherstepRate as internalSmootherstepRate } from "../internal/unit-step/smootherstepRate";
import { smoothstep as internalSmoothstep } from "../internal/unit-step/smoothstep";

/** Shared unit step operations. */
export namespace AutoMovieGeometryUnitStepOperations {
  export const smootherstep = internalSmootherstep;
  export const smootherstepAcceleration = internalSmootherstepAcceleration;
  export const smootherstepRate = internalSmootherstepRate;
  export const smoothstep = internalSmoothstep;
}
