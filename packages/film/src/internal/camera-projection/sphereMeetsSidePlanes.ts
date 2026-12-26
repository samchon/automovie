import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieDeliveryCropNdc } from "./IAutoMovieDeliveryCropNdc";
import type { ISphereSideScales } from "./ISphereSideScales";

export function sphereMeetsSidePlanes(
  local: IAutoMovieVector3,
  depth: number,
  radius: number,
  halfX: number,
  halfY: number,
  crop: IAutoMovieDeliveryCropNdc,
  scales?: ISphereSideScales,
): boolean {
  const rightDistance: number = local.x - depth * halfX * crop.right;
  const leftDistance: number = -local.x + depth * halfX * crop.left;
  const topDistance: number = local.y - depth * halfY * crop.top;
  const bottomDistance: number = -local.y + depth * halfY * crop.bottom;
  return (
    rightDistance <=
      radius * (scales?.right ?? planeScale(halfX * crop.right)) &&
    leftDistance <=
      radius * (scales?.left ?? planeScale(halfX * crop.left)) &&
    topDistance <=
      radius * (scales?.top ?? planeScale(halfY * crop.top)) &&
    bottomDistance <=
      radius * (scales?.bottom ?? planeScale(halfY * crop.bottom))
  );
}

function planeScale(slope: number): number {
  return slope >= -1e150 && slope <= 1e150
    ? Math.sqrt(1 + slope * slope)
    : AutoMovieGeometryMath.hypot(1, slope);
}
