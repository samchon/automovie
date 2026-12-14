import type {
  IAutoMovieOpeningSweep,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

/*
 * Whether two world boxes share a point.
 */
export function boxesMeet(
  sweep: IAutoMovieOpeningSweep,
  box: IAutoMovieSubjectBox,
): boolean {
  return (["x", "y", "z"] as const).every(
    (axis: "x" | "y" | "z"): boolean =>
      sweep.min[axis] <= box.max[axis] && box.min[axis] <= sweep.max[axis],
  );
}
