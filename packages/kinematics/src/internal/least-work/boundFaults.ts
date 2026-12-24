import type { IAutoMovieRigRange } from "@automovie/interface";

import { controlRange } from "../motion-measuring/controlRange";
import { monomialControls } from "../motion-measuring/monomialControls";
import type { ICubicBounds } from "./ICubicBounds";
import type { IEnclosed } from "./IEnclosed";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import type { ISampled } from "./ISampled";
import { restartCubic } from "./restartCubic";
import { searchFaults } from "./searchFaults";
import { sizeRow } from "./sizeRow";
import { weighRows } from "./weighRows";

/**
 * Find where a number that is no cubic of the coordinates leaves its bounds.
 *
 * Over a part of the time every coordinate stays between its control values. The number is
 * bounded over that box, and the part is halved where the bound does not decide. The bound comes
 * nearer with the length of the part.
 *
 * @param shortest Length below which a part is not cut any more, seconds.
 * @param boundsOver Bounds the number while each coordinate of the stretch is anywhere in its range.
 *   For ranges without a width both bounds are the number itself.
 */
export function boundFaults(
  { start, seconds, curves }: IJointStretch,
  { least, most, tolerance, unit }: Omit<ICubicBounds, "scale">,
  shortest: number,
  boundsOver: (ranges: readonly IAutoMovieRigRange[]) => IAutoMovieRigRange,
): readonly IFault[] {
  const over = (from: number, to: number): IAutoMovieRigRange =>
    boundsOver(
      curves.map((curve: Float64Array): IAutoMovieRigRange => {
        const [low, high] = controlRange(
          monomialControls(restartCubic(curve, from - start), to - from),
        );
        return { least: low, most: high };
      }),
    );
  const beyond = (range: IAutoMovieRigRange): number => Math.max(
    range.most - most,
    least - range.least,
  );
  return searchFaults({
    seconds: seconds > 0 ? [start, start + seconds] : [start],
    shortest,
    side: "right",
    read: (second: number): ISampled =>
      weighRows(second, [
        sizeRow("", unit, over(second, second).most, [least, most], tolerance),
      ]),
    enclose: (first: ISampled, last: ISampled): IEnclosed => {
      const whole: number = beyond(over(first.second, last.second));
      const read: number = Math.max(
        ...[first, last].map(({ rows: [row] }: ISampled): number => beyond({ least: row!.value, most: row!.value })),
      );
      return {
        holds: whole <= tolerance,
        slack: Math.max(0, whole - read) / tolerance,
      };
    },
  }).faults;
}
