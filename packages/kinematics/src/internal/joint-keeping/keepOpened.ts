import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { addCurves } from "../least-work/addCurves";
import { foldCurve } from "../least-work/foldCurve";
import { followTable } from "../least-work/followTable";
import { keepRange } from "./keepRange";

/**
 * Let a joint rest at a stop that another joint moves, where its curve would pass it.
 *
 * What the joint is away from the stop is a curve as well, so it comes to rest at 0 as at a stop that stands, and then
 * goes along with the stop.
 *
 * @param by What opens the range, with its joint laid in `joints` already.
 * @param isRead Whether something asks for the value of the joint itself at a second.
 * @param near Greatest difference of two values of the joint that are one.
 * @param slack Way past the stop that counts as none.
 * @returns The curve or the value, or `null` where the joint stays within its range as it is.
 */
export function keepOpened(
  { coordinate: opening, rows }: IAutoMovieResolvedCoordinate.IBy,
  coordinate: number,
  { coordinates, still, interval }: Pick<IAutoMovieResolvedPieces, "coordinates" | "still" | "interval">,
  isRead: (second: number) => boolean,
  near: number,
  slack: number,
): IAutoMovieStagedCurve | Float64Array | null {
  const curveOf = (number: number): IAutoMovieStagedCurve =>
    coordinates[number] ?? standCurve("scalar", [still[number]!], interval);
  if (
    interval.start >= interval.end ||
    (coordinates[coordinate] === null &&
    coordinates[opening] === null)
  )
    return null;
  let kept: IAutoMovieStagedCurve = curveOf(coordinate);
  let isKept: boolean = true;
  for (
    const [column, least, most] of
    [
      [1, 0, Infinity],
      [2, -Infinity, 0],
    ] as const
  ) {
    const stop: IAutoMovieStagedCurve = followTable(
      curveOf(opening),
      rows.filter((_, index) => index % 3 === 0 || index % 3 === column),
      near,
    );
    const away: IAutoMovieStagedCurve = addCurves(kept, {
      ...stop,
      coefficients: stop.coefficients.map((one) => -one),
    });
    const stopped: IAutoMovieStagedCurve = keepRange(
      away,
      least,
      most,
      isRead,
      slack,
    );
    if (stopped === away) continue;
    kept = addCurves(stopped, stop);
    isKept = false;
  }
  return isKept ? null : foldCurve(kept);
}
