import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";

/** Scalar consumers of the same rotated principal tensor. */
export namespace AutoMovieEnginePhysicalInertiaTensor {
  /**
   * The inertia tensor of rigid parts about one point, in their common frame:
   * each part's principal tensor turned into that frame, `R diag(I) R^T`, plus
   * its mass moved to the point by the parallel-axis theorem, `m (|d|² E - d
   * dᵀ)` with `d` the part's centre less the point.
   *
   * The one owner of that sum in the engine: `combinePhysicalMassProperties`
   * reads it about the parts' combined centre, and the whole-body momentum of a
   * posed body (`AutoMovieEngineKinematics.resolveAutoMovieMomentum`) about the
   * body's centre of mass. A part may have zero principal moments, a point mass
   * such as a held load; the caller admits its inputs, since what counts as
   * admissible differs between them.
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
    const turned: readonly ((rotation: IAutoMovieQuaternion) => Entries)[] =
      parts.map(preparePrincipal);
    return (
      placed: readonly IPlacement[],
      about: IAutoMovieVector3,
    ): number[][] => {
      const tensor: number[][] = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      for (let i: number = 0; i < turned.length; i++) {
        const { centerOfMass, inertiaRotation }: IPlacement = placed[i]!;
        const own: Entries = turned[i]!(inertiaRotation);
        const moved: Entries = parallel(parts[i]!.mass, centerOfMass, about);
        for (let k: number = 0; k < 9; k++)
          tensor[Math.floor(k / 3)]![k % 3]! += own[k]! + moved[k]!;
      }
      return tensor;
    };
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
   * A rigid part's intrinsic angular momentum at its supplied principal
   * rotation, in the angular velocity's frame, kg m²/s for SI inputs.
   *
   * The caller supplies the unit principal-to-common rotation and angular
   * velocity in radians per second. This reads the same nine entries as
   * assembling that part about its own centre and applying the result,
   * preserving the initial-zero accumulation and each row's left-to-right dot
   * product. The centre subtraction remains present to preserve non-finite
   * input propagation. Admission remains with the caller as in tensor assembly.
   * The result retains neither the part nor the velocity.
   */
  export function prepareSpin(
    part: IAutoMovieCombinePhysicalMassProperties.IPart,
  ): (
    rotation: IAutoMovieQuaternion,
    velocity: IAutoMovieVector3,
  ) => IAutoMovieVector3 {
    const turned: (rotation: IAutoMovieQuaternion) => Entries =
      preparePrincipal(part);
    const moved: Entries = parallel(
      part.mass,
      part.centerOfMass,
      part.centerOfMass,
    );
    return (
      rotation: IAutoMovieQuaternion,
      velocity: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      const own: Entries = turned(rotation);
      return {
        x:
          (0 + (own[0] + moved[0])) * velocity.x +
          (0 + (own[1] + moved[1])) * velocity.y +
          (0 + (own[2] + moved[2])) * velocity.z,
        y:
          (0 + (own[3] + moved[3])) * velocity.x +
          (0 + (own[4] + moved[4])) * velocity.y +
          (0 + (own[5] + moved[5])) * velocity.z,
        z:
          (0 + (own[6] + moved[6])) * velocity.x +
          (0 + (own[7] + moved[7])) * velocity.y +
          (0 + (own[8] + moved[8])) * velocity.z,
      };
    };
  }
}

/*
 * The nine entries of a tensor, row by row.
 */
type Entries = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

/*
 * Immutable canonical columns, read only by pure quaternion rotation.
 */
const BASIS_X: Readonly<IAutoMovieVector3> = { x: 1, y: 0, z: 0 };

/*
 * The second immutable canonical column.
 */
const BASIS_Y: Readonly<IAutoMovieVector3> = { x: 0, y: 1, z: 0 };

/*
 * The third immutable canonical column.
 */
const BASIS_Z: Readonly<IAutoMovieVector3> = { x: 0, y: 0, z: 1 };

/*
 * One part's nine entries about its own centre at a principal rotation.
 */
function preparePrincipal(
  part: AutoMovieEnginePhysicalInertiaTensor.IMass,
): (rotation: IAutoMovieQuaternion) => Entries {
  const { x: ix, y: iy, z: iz }: IAutoMovieVector3 = part.inertia;
  return (rotation: IAutoMovieQuaternion): Entries => {
    const a: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      BASIS_X,
    );
    const b: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      BASIS_Y,
    );
    const c: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      BASIS_Z,
    );

    // In I_k a_k[row] a_k[column], the first product is identical for every
    // column. Sharing it preserves the original left-associated product.
    const ax: number = ix * a.x;
    const ay: number = ix * a.y;
    const az: number = ix * a.z;
    const bx: number = iy * b.x;
    const by: number = iy * b.y;
    const bz: number = iy * b.z;
    const cx: number = iz * c.x;
    const cy: number = iz * c.y;
    const cz: number = iz * c.z;

    // Keep the initial zero and the x/y/z sum order from the axis reduction.
    // Off-diagonal orders are independent because their rounding can differ.
    return [
      0 + ax * a.x + bx * b.x + cx * c.x,
      0 + ax * a.y + bx * b.y + cx * c.y,
      0 + ax * a.z + bx * b.z + cx * c.z,
      0 + ay * a.x + by * b.x + cy * c.x,
      0 + ay * a.y + by * b.y + cy * c.y,
      0 + ay * a.z + by * b.z + cy * c.z,
      0 + az * a.x + bz * b.x + cz * c.x,
      0 + az * a.y + bz * b.y + cz * c.y,
      0 + az * a.z + bz * b.z + cz * c.z,
    ];
  };
}

/*
 * The nine entries a mass at a centre adds about a point, the parallel-axis
 * theorem.
 */
function parallel(
  mass: number,
  center: IAutoMovieVector3,
  about: IAutoMovieVector3,
): Entries {
  const x: number = center.x - about.x;
  const y: number = center.y - about.y;
  const z: number = center.z - about.z;
  const squared: number = x * x + y * y + z * z;
  return [
    mass * (squared - x * x),
    mass * (0 - x * y),
    mass * (0 - x * z),
    mass * (0 - y * x),
    mass * (squared - y * y),
    mass * (0 - y * z),
    mass * (0 - z * x),
    mass * (0 - z * y),
    mass * (squared - z * z),
  ];
}
