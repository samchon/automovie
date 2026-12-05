import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";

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
   */
  export function prepareCompute(
    parts: readonly IMass[],
  ): (placed: readonly IPlacement[], about: IAutoMovieVector3) => number[][] {
    const prepared = parts.map((part) => ({
      mass: part.mass,
      turn: preparePrincipal(part),
    }));
    return (
      placed: readonly IPlacement[],
      about: IAutoMovieVector3,
    ): number[][] => {
      const tensor: number[][] = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      for (const [i, { mass, turn }] of prepared.entries()) {
        const { centerOfMass, inertiaRotation }: IPlacement = placed[i]!;
        const own: Entries = turn(inertiaRotation);
        const moved: Entries = parallel(mass, centerOfMass, about);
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

/** The nine entries of a tensor, row by row. */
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

/** First canonical column, read only by pure quaternion rotation. */
const BASIS_X: Readonly<IAutoMovieVector3> = { x: 1, y: 0, z: 0 };

/** Second canonical column. */
const BASIS_Y: Readonly<IAutoMovieVector3> = { x: 0, y: 1, z: 0 };

/** Third canonical column. */
const BASIS_Z: Readonly<IAutoMovieVector3> = { x: 0, y: 0, z: 1 };

/** Prepare one part's entries about its own centre at a principal rotation. */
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

/** Read the entries a mass at a centre adds about a point (parallel axis). */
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
