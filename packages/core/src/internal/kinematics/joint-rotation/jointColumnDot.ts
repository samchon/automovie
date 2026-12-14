import type { IAutoMovieVector3 } from "@automovie/interface";

/** Dot an axis with one completed column, in the original operation order. */
export function jointColumnDot(
  axis: IAutoMovieVector3,
  columns: Float64Array,
  offset: number,
): number {
  return (
    axis.x * columns[offset]! +
    axis.y * columns[offset + 1]! +
    axis.z * columns[offset + 2]!
  );
}
