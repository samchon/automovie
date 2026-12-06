import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalInertiaSpin } from "../internal/physical-inertia/preparePhysicalInertiaSpin";
import { preparePhysicalInertiaTensor } from "../internal/physical-inertia/preparePhysicalInertiaTensor";

/** Scalar consumers of the same rotated principal tensor. */
export namespace AutoMovieEnginePhysicalInertiaTensor {
  /**
   * Prepare the inertia tensor of rigid parts about one point.
   *
   * Each part adds `R diag(I) Rᵀ + m (|d|² E - d dᵀ)`, with `d` its centre
   * less the point. The engine's one owner of this sum; a point mass may have
   * zero moments, and the caller admits the inputs.
   *
   * @param parts The parts' masses and principal moments.
   * @returns From each part's placement, in order, and the point, the
   *   symmetric 3 × 3 tensor in the parts' units (kg m² for SI).
   * @returns From each part's centre and principal frame in the common frame,
   *   in the parts' order, and the point the tensor is taken about, in the
   *   common frame, the symmetric tensor, three rows of three, in the parts'
   *   mass and length units (kg m² for SI parts).
   */
  export function prepareCompute(
    parts: readonly IMass[],
  ): (placed: readonly IPlacement[], about: IAutoMovieVector3) => number[][] {
    return preparePhysicalInertiaTensor(parts);
  }

  /** A part's mass and principal moments. */
  export type IMass = Pick<
    IAutoMovieCombinePhysicalMassProperties.IPart,
    "mass" | "inertia"
  >;

  /** A part's centre and principal frame in the common frame. */
  export type IPlacement = Pick<
    IAutoMovieCombinePhysicalMassProperties.IPart,
    "centerOfMass" | "inertiaRotation"
  >;

  /**
   * Prepare a rigid part's intrinsic angular momentum reader, kg m²/s.
   *
   * It reads the unit principal-to-common rotation and the angular velocity,
   * rad/s, and matches the tensor about the part's own centre entry by entry,
   * in the same summation order; the centre subtraction stays so non-finite
   * inputs propagate. The caller admits the inputs.
   */
  export function prepareSpin(
    part: IAutoMovieCombinePhysicalMassProperties.IPart,
  ): (
    rotation: IAutoMovieQuaternion,
    velocity: IAutoMovieVector3,
  ) => IAutoMovieVector3 {
    return preparePhysicalInertiaSpin(part);
  }
}
