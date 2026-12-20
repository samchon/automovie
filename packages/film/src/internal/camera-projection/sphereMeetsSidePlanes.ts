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
      radius * (scales?.right ?? Math.hypot(1, halfX * crop.right)) &&
    leftDistance <=
      radius * (scales?.left ?? Math.hypot(1, halfX * crop.left)) &&
    topDistance <=
      radius * (scales?.top ?? Math.hypot(1, halfY * crop.top)) &&
    bottomDistance <=
      radius * (scales?.bottom ?? Math.hypot(1, halfY * crop.bottom))
  );
}
