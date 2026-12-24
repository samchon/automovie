import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { productGjkUpper } from "../physical-shape/gjk/productGjkUpper";
import { sumGjkUpper as upper } from "../physical-shape/gjk/sumGjkUpper";

// Bullet d3afe761 btContinuousConvexCollision.cpp:99-116 bounds a turn
// by its angular motion disc. Here use the full disc about the hinge,
// including the centre offset. The L1 radius encloses the Euclidean
// radius. A slider instead adds the largest absolute unit-axis travel.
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
