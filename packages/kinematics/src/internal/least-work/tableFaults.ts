import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
} from "@automovie/geometry";

import { rowPlane } from "../staging-reporting/rowPlane";
import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { isInsideTable } from "./isInsideTable";
import { isolateTableBorders } from "./isolateTableBorders";
import { planeFaults } from "./planeFaults";
import { restartCubic } from "./restartCubic";
import { tableCubic } from "./tableCubic";

/**
 * Compare a coordinate with a table over another one, linear between its rows.
 *
 * The time is cut where the other one passes a row. Between two rows the table is a line,
 * so the difference is one cubic and its test is exact. Beyond its rows a non-repeating
 * table keeps the value of its nearest row; a repeating table wraps its argument modulo
 * one round and adds the round's gain per period.
 *
 * @param stretch The coordinate and then the other one.
 * @param rows Rows of `width` numbers, the other one's value first and rising.
 * @param column Which number of a row the coordinate is compared with.
 * @param bounds Bounds of the coordinate less the value of the table.
 * @param repeats Whether the two-column table repeats modulo its span.
 * @param preparedBorders Optional immutable row crossings already isolated for `(other, seconds, rows, width)`.
 */
export function tableFaults(
  stretch: IJointStretch,
  rows: Float64Array,
  width: number,
  column: number,
  bounds: ICubicBounds,
  repeats: boolean = false,
  preparedBorders?: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[],
): IFault[] {
  const { start, seconds, curves: [own, other] } = stretch;
  if (!repeats) {
    if (isInsideTable(stretch, rows, width, column, bounds)) return [];
    const borders: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] =
      preparedBorders ?? isolateTableBorders(other!, seconds, rows, width);
    return planeFaults(start, seconds, borders, (from, inside) => {
      const follower = tableCubic(other!, from, inside, rows, width, column);
      return restartCubic(own!, from).map((value, power) => value - follower[power]!);
    }, bounds);
  }
  const origin: number = other![0]!;
  const o1: number = other![1]!;
  const o2: number = other![2]!;
  const o3: number = other![3]!;
  const isOtherConstant: boolean = o1 === 0 && o2 === 0 && o3 === 0;
  const { min, max } = isOtherConstant
    ? { min: 0, max: 0 }
    : AutoMovieGeometryCubicPieceOperations.cubicHullBounds(Float64Array.of(0, o1, o2, o3), 0, seconds);
  const last: number = rows.length - width;
  const firstX: number = rows[0]!;
  const round: number = rows[last]! - firstX;
  const gain: number = rows[last + column]! - rows[column]!;
  const fromTurn: number = Math.floor((origin + min - firstX) / round);
  const toTurn: number = Math.floor((origin + max - firstX) / round);
  const borders: AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] = [];
  if (!isOtherConstant) {
    for (let turn: number = fromTurn; turn <= toTurn + 1; ++turn) {
      const rowLimit: number = turn <= toTurn ? last : width;
      for (let row: number = 0; row < rowLimit; row += width) {
        const level: number = rows[row]! + turn * round;
        const offset: number = level - origin;
        if (offset < min) continue;
        if (offset > max) break;
        borders.push(...AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(other!, seconds, level).interior);
      }
    }
  }
  const begin: number = origin;
  return planeFaults(start, seconds, borders, (from, inside) => {
    const curve = restartCubic(other!, from);
    const moved = from * (o1 + from * (o2 + from * o3));
    const value = curve[0]!;
    const shift = value - begin;
    const low = begin - (value - shift) + (moved - shift);
    const change = inside * (curve[1]! + inside * (curve[2]! + inside * curve[3]!));
    const at = value + (low + change);
    let rounds: number = Math.floor((at - firstX) / round);
    if (at - rounds * round >= rows[last]!) rounds += 1;
    const wrapped = value - rounds * round;
    const line = rowPlane(rows, width, column, wrapped, low + change);
    const slope = line.slopes[0]!;
    let follower: Float64Array;
    if (slope === 0) {
      follower = Float64Array.of(line.base + rounds * gain, 0, 0, 0);
    } else {
      curve[0] = line.base + rounds * gain + slope * (wrapped - line.origin![0]! + low);
      for (let i = 1; i < 4; ++i) curve[i]! *= slope;
      follower = curve;
    }
    return restartCubic(own!, from).map((v, power) => v - follower[power]!);
  }, bounds);
}
