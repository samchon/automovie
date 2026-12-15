import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieResolveHydrodynamicForce,
} from "@automovie/interface";

import { SPHERE_DRAG } from "../../internal/motion-hydrodynamics/SPHERE_DRAG";
import { WATER_DENSITY } from "../../internal/motion-hydrodynamics/WATER_DENSITY";
import { hydrodynamicsPrepareResolve } from "../../internal/motion-hydrodynamics/hydrodynamicsPrepareResolve";
import { hydrodynamicsVolume } from "../../internal/motion-hydrodynamics/hydrodynamicsVolume";

/** Public hydrodynamic operations for Engine Motion. */
export namespace AutoMovieCoreMotionHydrodynamics {
  /** Fresh water density near its maximum at 4 °C, kg/m³. */
  export const WATER: number = WATER_DENSITY;

  /** Fixed dimensionless drag coefficient for the equivalent sphere. */
  export const DRAG: number = SPHERE_DRAG;

  /**
   * Prepare the buoyancy, drag and submerged volume of a body segment.
   *
   * The segment is an equal-volume sphere. Its submerged cap displaces water
   * and scales the frontal area used for quadratic drag. Pass velocity
   * relative to the water. The approximation uses one drag coefficient in
   * every direction and omits added mass and wave loads.
   * Buoyancy retains a power-of-two scale when the full weight is outside
   * the normal numeric range, so immersion is applied before final scaling.
   *
   * @see JoltPhysics 7f019b736a52, `Jolt/Physics/Collision/Shape/SphereShape.cpp`,
   * `SphereShape::GetSubmergedVolume` for the cap and immersion boundaries.
   * @see JoltPhysics 7f019b736a52, `Jolt/Physics/Body/Body.cpp`,
   * `Body::ApplyBuoyancyImpulse` for the buoyant force.
   * @see https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-of-a-sphere/
   * @throws {Error} When volume or density is nonpositive.
   */
  export function prepareResolve(
    props: Pick<
      IAutoMovieResolveHydrodynamicForce.IProps,
      "volume" | "surface" | "density" | "gravity"
    >,
  ): (
    segment: Pick<
      IAutoMovieResolveHydrodynamicForce.IProps,
      "centre" | "velocity"
    >,
  ) => IAutoMovieResolveHydrodynamicForce.IForce {
    return hydrodynamicsPrepareResolve(props);
  }

  /**
   * Sum solid collider volumes in cubic metres. Overlaps contribute once per
   * collider.
   */
  export function volume(segment: IAutoMoviePhysicalSegment): number {
    return hydrodynamicsVolume(segment);
  }
}
