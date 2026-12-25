import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { productGjkUpper } from "../physical-shape/gjk/productGjkUpper";
import { sumGjkUpper as upper } from "../physical-shape/gjk/sumGjkUpper";

/**
 * Whether two boxes stay apart by the room that one takes on its whole way: the disc about its
 * hinge, or its travel along each axis. The sum of the coordinates bounds the disc's radius.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): a turn bounded by the disc of its motion
 */
export function sweepSeparated(
  moving: IAutoMoviePhysicalShapeBox, fixed: IAutoMoviePhysicalShapeBox,
  pivot: IAutoMovieVector3 | null, direction: IAutoMovieVector3, travel: number,
): boolean {
  const center: IAutoMovieVector3 = moving.transform.position;
  const origin: IAutoMovieVector3 = pivot ?? center;
  let reach: number = upper(radius(moving), radius(fixed));
  if (pivot) {
    for (const key of ["x", "y", "z"] as const)
      reach =
        upper(reach, upper(Math.max(center[key], pivot[key]), -Math.min(center[key], pivot[key])));
  } else {
    const norm: number = upper(
      upper(Math.abs(direction.x), Math.abs(direction.y)),
      Math.abs(direction.z),
    );
    reach = upper(reach, productGjkUpper(norm, travel, norm * travel));
  }
  for (const key of ["x", "y", "z"] as const) {
    const other: number = fixed.transform.position[key];
    if (
      upper(Math.min(origin[key], other), reach) <
      Math.max(origin[key], other)
    )
      return true;
  }
  return false;

  function radius({ halfExtents: v }: IAutoMoviePhysicalShapeBox): number {
    return upper(upper(v.x, v.y), v.z);
  }
}
