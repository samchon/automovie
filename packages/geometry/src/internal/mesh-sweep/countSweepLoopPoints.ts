import type {
  IAutoMovieGeometryError,
  IAutoMovieMeshSweep,
  IAutoMovieResult,
  IAutoMovieSweep,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";

/**
 * Count the points of each loop's ring, the outer loop first.
 *
 * A polygon under parameter correspondence keeps its corners. Every other loop
 * takes the stated columns, so a sweep with such a loop and no columns is
 * refused.
 */
export function countSweepLoopPoints(
  props: IAutoMovieMeshSweep.IProps,
): IAutoMovieResult<number[], IAutoMovieGeometryError, null> {
  const { columns, sweep }: typeof props = props;
  if (columns !== undefined && (!Number.isSafeInteger(columns) || columns < 3))
    return refuseGeometry("mesh", "sweep mesh columns must be an integer of at least 3", {
      path: "$input.columns", value: columns,
    });
  const first: IAutoMovieSweep.IParameterStation = sweep.stations[0]!;
  const counts: number[] = [];
  for (const loop of [first.section, ...(first.holes ?? [])]) {
    const count: number | undefined =
      sweep.correspondence === "parameter" && loop.type === "polygon"
        ? loop.points.length
        : columns;
    if (count === undefined)
      return refuseGeometry("mesh", "a sweep section without corners of its own needs columns", {
        path: "$input.columns", value: columns,
        expected: "The number of points on each ring, at least 3",
        fix: "State columns for the accuracy that the section needs.",
      });
    counts.push(count);
  }
  return { success: true, value: counts };
}
