import type {
  IAutoMovieBuiltSpace,
  IAutoMovieDrawingScheduleBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { axisAlignedCellBox } from "./axisAlignedCellBox";
import { boxOf } from "./boxOf";

export function drawingSpaceBox(
  space: IAutoMovieBuiltSpace,
): IAutoMovieDrawingScheduleBox | null {
  if (space.shell !== undefined) return boxOf(space.shell.vertices);
  if (space.cells.length === 0) return null;
  const corners: IAutoMovieVector3[] = [];
  for (const cell of space.cells) {
    const box: IAutoMovieDrawingScheduleBox | null = axisAlignedCellBox(
      cell.planes,
    );
    if (box === null) return null;
    corners.push(box.min, box.max);
  }
  return boxOf(corners);
}
