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
