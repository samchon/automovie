import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryExactPolynomialsOperations as Polynomial,
} from "@automovie/geometry";

import { rowPlane } from "../staging-reporting/rowPlane";
import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { firstTableRow } from "./firstTableRow";
import { planeFaults } from "./planeFaults";
import { sumCubics } from "./sumCubics";

/**
 * Compare a coordinate with a table over another one, linear between its rows.
 *
 * The time is cut where the other one passes a row. Between two rows the table is a line,
 * so the difference is one cubic and its test is exact. Beyond its rows a table keeps the
 * value of its nearest one.
 *
 * @param stretch The coordinate and then the other one.
 * @param rows Rows of `width` numbers, the other one's value first and rising.
 * @param column Which number of a row the coordinate is compared with.
 * @param bounds Bounds of the coordinate less the value of the table.
 */
export function tableFaults(
  { start, seconds, curves: [own, other] }: IJointStretch,
  rows: Float64Array,
  width: number,
  column: number,
  bounds: ICubicBounds,
): IFault[] {
  const origin: number = other![0]!;
  const local = Float64Array.of(0, other![1]!, other![2]!, other![3]!);
  const { min, max } = Cubic.cubicHullBounds(local, 0, seconds);
  const borders: Polynomial.IGridRoot[] = [];
  for (let row = firstTableRow(rows, width, origin, min); row < rows.length; row += width) {
    const level: number = rows[row]!;
    if (level - origin > max) break;
    borders.push(...Polynomial.encloseCubicLevel(other!, seconds, level).interior);
  }
  return planeFaults(start, seconds, borders, (at) => {
    const { base, slopes, origin: anchor } = rowPlane(rows, width, column, origin, Cubic.cubicValue(local, 0, at));
    const rise: number = slopes[0]!;
    const intercept: number = base + rise * (origin - (anchor?.[0] ?? origin));
    return sumCubics([own!, local], [1, -rise], -intercept);
  }, bounds);
}
