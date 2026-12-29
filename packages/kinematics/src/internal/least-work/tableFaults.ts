import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryExactPolynomialsOperations as Polynomial,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import { rowPlane } from "../staging-reporting/rowPlane";
import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { firstTableRow } from "./firstTableRow";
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
 */
export function tableFaults(
  stretch: IJointStretch,
  rows: Float64Array,
  width: number,
  column: number,
  bounds: ICubicBounds,
  repeats: boolean = false,
): IFault[] {
  const { start, seconds, curves: [own, other] } = stretch;
  const origin: number = other![0]!;
  const o1: number = other![1]!;
  const o2: number = other![2]!;
  const o3: number = other![3]!;
  const isOtherConstant: boolean = o1 === 0 && o2 === 0 && o3 === 0;
  const isOtherLinear: boolean = !isOtherConstant && o2 === 0 && o3 === 0;
  const { min, max } = isOtherConstant
    ? { min: 0, max: 0 }
    : Cubic.cubicHullBounds(Float64Array.of(0, o1, o2, o3), 0, seconds);
  if (!repeats) {
    if (isStrictlyInsideTable(own!, seconds, origin, min, max, rows, width, column, bounds))
      return [];
    let borders: readonly Polynomial.IGridRoot[] | undefined =
      stretch.tableBorders?.get(rows);
    if (borders === undefined) {
      const found: Polynomial.IGridRoot[] = [];
      if (!isOtherConstant) {
        const linearDelta: number = isOtherLinear ? o1 * seconds : 0;
        const linearEnd: number = origin + linearDelta;
        for (let row = firstTableRow(rows, width, origin, min); row < rows.length; row += width) {
          const level: number = rows[row]!;
          if (level - origin > max) break;
          if (isOtherLinear) {
            const pad: number =
              4 * Number.EPSILON * (Math.abs(origin) + Math.abs(linearDelta) + Math.abs(level));
            if (o1 > 0 ? level <= origin || level > linearEnd + pad : level >= origin || level < linearEnd - pad)
              continue;
          }
          found.push(...Polynomial.encloseCubicLevel(other!, seconds, level).interior);
        }
      }
      borders = found;
      (stretch.tableBorders ??= new Map()).set(rows, borders);
    }
    return planeFaults(start, seconds, borders, (from, inside) => {
      const follower = tableCubic(other!, from, inside, rows, width, column);
      return restartCubic(own!, from).map((value, power) => value - follower[power]!);
    }, bounds);
  }
  const last: number = rows.length - width;
  const firstX: number = rows[0]!;
  const round: number = rows[last]! - firstX;
  const gain: number = rows[last + column]! - rows[column]!;
  const fromTurn: number = Math.floor((origin + min - firstX) / round);
  const toTurn: number = Math.floor((origin + max - firstX) / round);
  const borders: Polynomial.IGridRoot[] = [];
  if (!isOtherConstant) {
    for (let turn: number = fromTurn; turn <= toTurn + 1; ++turn) {
      const rowLimit: number = turn <= toTurn ? last : width;
      for (let row: number = 0; row < rowLimit; row += width) {
        const level: number = rows[row]! + turn * round;
        const offset: number = level - origin;
        if (offset < min) continue;
        if (offset > max) break;
        borders.push(...Polynomial.encloseCubicLevel(other!, seconds, level).interior);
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

/**
 * Conservative Bezier-hull certificate proving `own - table(other)` stays strictly inside
 * `[bounds.least - bounds.tolerance, bounds.most + bounds.tolerance]` over `[0, seconds]`,
 * skipping exact row isolation when no fault is possible.
 */
function isStrictlyInsideTable(
  own: Float64Array,
  seconds: number,
  origin: number,
  otherMin: number,
  otherMax: number,
  rows: Float64Array,
  width: number,
  column: number,
  bounds: ICubicBounds,
): boolean {
  if (seconds < 0 || rows.length < width || bounds.tolerance === Infinity)
    return false;
  const { overflowsBinary64 } = AutoMovieGeometryMath;
  const ownOrigin: number = own[0]!;
  const { min: dMin, max: dMax } = own[1] === 0 && own[2] === 0 && own[3] === 0
    ? { min: 0, max: 0 }
    : Cubic.cubicHullBounds(Float64Array.of(0, own[1]!, own[2]!, own[3]!), 0, seconds);
  const ownMin: number = ownOrigin + dMin;
  const ownMax: number = ownOrigin + dMax;
  if (
    overflowsBinary64(ownMin) ||
    overflowsBinary64(ownMax) ||
    overflowsBinary64(origin + otherMin) ||
    overflowsBinary64(origin + otherMax)
  )
    return false;
  // Keep far from binary64 overflow so `cubicAllowance` and `own - follower` cannot overflow.
  const limit: number = 1e100;
  if (
    Math.abs(ownMin) > limit ||
    Math.abs(ownMax) > limit ||
    Math.abs(origin) > limit ||
    Math.abs(otherMin) > limit ||
    Math.abs(otherMax) > limit ||
    seconds > limit
  )
    return false;
  let colMin: number = Infinity;
  let colMax: number = -Infinity;
  for (const change of [otherMin, otherMax]) {
    const line = rowPlane(rows, width, column, origin, change);
    const fixed: number = line.origin?.[0] ?? origin;
    const value: number = line.base + line.slopes[0]! * (origin - fixed + change);
    if (overflowsBinary64(value) || Math.abs(value) > limit) return false;
    if (value < colMin) colMin = value;
    if (value > colMax) colMax = value;
  }
  for (
    let at: number = firstTableRow(rows, width, origin, otherMin);
    at < rows.length && rows[at]! - origin <= otherMax;
    at += width
  ) {
    const value: number = rows[at + column]!;
    if (overflowsBinary64(value) || Math.abs(value) > limit) return false;
    if (value < colMin) colMin = value;
    if (value > colMax) colMax = value;
  }
  if (colMin > colMax) return false;
  const mag: number =
    Math.abs(ownMin) +
    Math.abs(ownMax) +
    Math.abs(colMin) +
    Math.abs(colMax) +
    Math.abs(bounds.tolerance) +
    1;
  const pad: number = 64 * Number.EPSILON * mag;
  if (overflowsBinary64(pad)) return false;
  const lowSafe: boolean =
    bounds.least === -Infinity ||
    ownMin - colMax > bounds.least - bounds.tolerance + pad;
  const highSafe: boolean =
    bounds.most === Infinity ||
    ownMax - colMin < bounds.most + bounds.tolerance - pad;
  return lowSafe && highSafe;
}
