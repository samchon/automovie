import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IPhysicalInertiaEntries } from "./IPhysicalInertiaEntries";
import { PHYSICAL_INERTIA_BASIS } from "./PHYSICAL_INERTIA_BASIS";

/** Prepare one part's entries about its own centre at a principal rotation. */
export function preparePhysicalPrincipalInertia(
  part: Pick<IAutoMovieCombinePhysicalMassProperties.IPart, "inertia">,
): (rotation: IAutoMovieQuaternion) => IPhysicalInertiaEntries {
  const { x: ix, y: iy, z: iz }: IAutoMovieVector3 = part.inertia;
  return (rotation: IAutoMovieQuaternion): IPhysicalInertiaEntries => {
    const a: IAutoMovieVector3 = rotateVector(
      rotation,
      PHYSICAL_INERTIA_BASIS[0],
    );
    const b: IAutoMovieVector3 = rotateVector(
      rotation,
      PHYSICAL_INERTIA_BASIS[1],
    );
    const c: IAutoMovieVector3 = rotateVector(
      rotation,
      PHYSICAL_INERTIA_BASIS[2],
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

    // The tensor is symmetric, so each pair of mirrored entries is one sum.
    const xy: number = 0 + ax * a.y + bx * b.y + cx * c.y;
    const xz: number = 0 + ax * a.z + bx * b.z + cx * c.z;
    const yz: number = 0 + ay * a.z + by * b.z + cy * c.z;
    return [
      0 + ax * a.x + bx * b.x + cx * c.x,
      xy,
      xz,
      xy,
      0 + ay * a.y + by * b.y + cy * c.y,
      yz,
      xz,
      yz,
      0 + az * a.z + bz * b.z + cz * c.z,
    ];
  };
}
