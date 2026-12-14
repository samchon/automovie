import type {
  IAutoMovieMovablePanel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { transformPoint } from "../matrix/matrix4/transformPoint";
import type { ILeaf } from "./ILeaf";
import { preparePlanarHull } from "./preparePlanarHull";

/*
 * Place a panel's element-local `(0, 0)` to `(width, height)` rectangle in the
 * world under its resting frame.
 */
export function leafAtRest(
  base: readonly number[],
  panel: IAutoMovieMovablePanel,
): ILeaf {
  const corners: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: panel.width, y: 0, z: 0 },
    { x: panel.width, y: panel.height, z: 0 },
    { x: 0, y: panel.height, z: 0 },
  ].map(
    (corner: IAutoMovieVector3): IAutoMovieVector3 =>
      transformPoint(base, corner),
  );
  const heights: number[] = corners.map(
    (corner: IAutoMovieVector3): number => corner.y,
  );
  return {
    polygon: preparePlanarHull()(corners),
    low: Math.min(...heights),
    high: Math.max(...heights),
  };
}
