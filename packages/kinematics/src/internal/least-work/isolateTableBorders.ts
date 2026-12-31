import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import { firstTableRow } from "./firstTableRow";

const { cubicRange } = AutoMovieGeometryCubicPieceOperations;
const { encloseCubicLevel } = AutoMovieGeometryExactPolynomialsOperations;
const { overflowsBinary64 } = AutoMovieGeometryMath;

/**
 * Isolate every interior crossing of a cubic `leader` over `[0, seconds]` with the
 * rising key column (`index % width === 0`) of a non-repeating table `rows`.
 *
 * Constant pieces have zero interior crossings. Non-constant pieces compute the
 * closed-form cubic extremum range `[least, greatest]` (quadratic derivative roots)
 * with outward binary64 guard so table keys never reached by the cubic skip exact
 * polynomial root isolation completely.
 */
export function isolateTableBorders(
  leader: Float64Array,
  seconds: number,
  rows: Float64Array,
  width: number,
): readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] {
  const c1: number = leader[1]!;
  const c2: number = leader[2]!;
  const c3: number = leader[3]!;
  if (c1 === 0 && c2 === 0 && c3 === 0) return EMPTY_BORDERS;
  const origin: number = leader[0]!;
  const isLinear: boolean = c2 === 0 && c3 === 0;
  let min: number;
  let max: number;
  if (isLinear) {
    const delta: number = c1 * seconds;
    if (overflowsBinary64(delta)) {
      min = -Infinity;
      max = Infinity;
    } else {
      min = delta < 0 ? delta : 0;
      max = delta > 0 ? delta : 0;
    }
  } else {
    const range = cubicRange(leader, 0, 0, seconds, 0);
    const lo: number = range.least - origin;
    const hi: number = range.greatest - origin;
    if (overflowsBinary64(lo) || overflowsBinary64(hi)) {
      min = -Infinity;
      max = Infinity;
    } else {
      const pad: number =
        16 * Number.EPSILON * (Math.abs(origin) + Math.abs(range.least) + Math.abs(range.greatest) + 1);
      min = lo - pad;
      max = hi + pad;
    }
  }
  const linearDelta: number = isLinear ? c1 * seconds : 0;
  const linearEnd: number = origin + linearDelta;
  const linearSafe: boolean =
    isLinear &&
    !overflowsBinary64(linearDelta) &&
    !overflowsBinary64(linearEnd);
  const firstRow: number = firstTableRow(rows, width, origin, min);
  if (firstRow >= rows.length || rows[firstRow]! - origin > max)
    return EMPTY_BORDERS;
  const borders: AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] = [];
  for (let row: number = firstRow; row < rows.length; row += width) {
    const level: number = rows[row]!;
    if (level - origin > max) break;
    if (linearSafe) {
      const pad: number =
        4 *
        Number.EPSILON *
        (Math.abs(origin) + Math.abs(linearDelta) + Math.abs(level));
      if (
        !overflowsBinary64(pad) &&
        (c1 > 0
          ? level <= origin || level > linearEnd + pad
          : level >= origin || level < linearEnd - pad)
      )
        continue;
    }
    borders.push(...encloseCubicLevel(leader, seconds, level).interior);
  }
  return borders;
}

const EMPTY_BORDERS: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] = [];
