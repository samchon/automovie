import type { IAutoMovieModelDrawingFinish } from "@automovie/interface";

import type { IFinishCell } from "./IFinishCell";
import { roundWall } from "./roundWall";

/** Metres of one unit in a cell. */
export function finishUnit(
  unit: IAutoMovieModelDrawingFinish.Unit,
  { half, shape, wall }: IFinishCell,
): number {
  switch (unit) {
    case "shortest":
      return Math.min(half.x, half.y, half.z);
    case "wall":
      return (wall ??
        (shape &&
        roundWall(shape)?.thickness) ??
        Math.min(half.x, half.z)) /
        2;
    case "x":
    case "y":
    case "z":
      return half[unit];
  }
}
