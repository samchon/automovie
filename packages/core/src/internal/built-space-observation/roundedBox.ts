import type {
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IInterval } from "../built-space-slice/IInterval";
import { between } from "./between";
import { capsule } from "./capsule";
import { hull } from "./hull";
import { meet } from "./meet";

/**
 * The open parameter interval where the line is nearer than `radius` in plan
 * to a box's plan rectangle, or null when it never is: the rectangle itself
 * and the capsules of its four edges.
 */
export function roundedBox(
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  box: IAutoMovieSubjectBox,
  radius: number,
): IInterval | null {
  const corners: IAutoMovieVector3[] = [
    { x: box.min.x, y: 0, z: box.min.z },
    { x: box.max.x, y: 0, z: box.min.z },
    { x: box.max.x, y: 0, z: box.max.z },
    { x: box.min.x, y: 0, z: box.max.z },
  ];
  return hull([
    meet(
      between({ start: from.x, rate: direction.x }, box.min.x, box.max.x),
      between({ start: from.z, rate: direction.z }, box.min.z, box.max.z),
    ),
    ...corners.map(
      (corner: IAutoMovieVector3, index: number): IInterval | null =>
        capsule(from, direction, corner, corners[(index + 1) % 4]!, radius),
    ),
  ]);
}
