import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import type { ISampled } from "./ISampled";
import { searchFaults } from "./searchFaults";
import { sizeRow } from "./sizeRow";
import { weighRows } from "./weighRows";

/**
 * Find where a number that is no cubic of the coordinates leaves its bounds.
 *
 * @param valueOf Gives the number for the values of the coordinates of the stretch.
 */
export function boundFaults(
  { start, seconds, curves }: IJointStretch,
  { least, most, tolerance, unit }: Omit<ICubicBounds, "scale">,
  valueOf: (values: readonly number[]) => number,
): readonly IFault[] {
  const values: number[] = new Array<number>(curves.length);
  return searchFaults({
    parts: [{ start, end: start + seconds, still: false }],
    side: "right",
    read: (second: number): ISampled => {
      const elapsed: number = second - start;
      for (let i: number = 0; i < curves.length; ++i)
        values[i] = AutoMovieGeometryCubicPieceOperations.cubicValue(curves[i]!, 0, elapsed);
      return weighRows(second, [
        sizeRow("", unit, valueOf(values), [least, most], tolerance),
      ]);
    },
  }).faults;
}
