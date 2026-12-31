import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalInertiaSpin } from "../../internal/physical-inertia/preparePhysicalInertiaSpin";
import { preparePhysicalInertiaTensor } from "../../internal/physical-inertia/preparePhysicalInertiaTensor";

/** Scalar consumers of the same rotated principal tensor. */
export namespace AutoMovieGeometryPhysicalInertiaTensor {
  /**
   * Prepare the inertia tensor of rigid parts about one point.
   *
   * Each part adds `R diag(I) Rᵀ + m (|d|² E - d dᵀ)`, with `d` its centre
   * less the point. The engine's one owner of this sum; a point mass may have
   * zero moments, and the caller admits the inputs.
   *
   * @param parts The parts' masses and principal moments.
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
   * The momentum is about the part's own centre, so its mass and place do not
   * enter it. The caller admits the inputs.
   *
   * @param part The part whose principal moments are read once here.
   * @returns From the unit principal-to-common rotation and the angular
   *   velocity in the common frame, rad/s, the momentum in the common frame.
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
