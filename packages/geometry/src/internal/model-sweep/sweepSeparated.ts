import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Whether two boxes stay apart by the room that one takes on its whole way: the disc about its
 * hinge, or its travel along each axis. The sum of the coordinates bounds the disc's radius.
 * Boxes nearer than the weld distance count as touching, which covers the rounding of the sums.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): a turn bounded by the disc of its motion
 */
export function sweepSeparated(
  moving: IAutoMoviePhysicalShapeBox, fixed: IAutoMoviePhysicalShapeBox,
  pivot: IAutoMovieVector3 | null, direction: IAutoMovieVector3, travel: number,
): boolean {
  const center: IAutoMovieVector3 = moving.transform.position;
  const origin: IAutoMovieVector3 = pivot ?? center;
  let reach: number = radius(moving) + radius(fixed);
  if (pivot)
    for (const key of ["x", "y", "z"] as const)
      reach +=
      Math.abs(center[key] - pivot[key]);
  else reach +=
    (Math.abs(direction.x) +
    Math.abs(direction.y) +
    Math.abs(direction.z)) * travel;
  return (["x", "y", "z"] as const).some((key): boolean => {
    const [a, b]: [number, number] = [
      origin[key],
      fixed.transform.position[key],
    ];
    return Math.abs(a - b) > reach + weldDistance(Math.abs(a) + Math.abs(b) + reach);
  });

  function radius({ halfExtents: v }: IAutoMoviePhysicalShapeBox): number {
    return v.x + v.y + v.z;
  }
}
