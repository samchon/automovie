import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryExactPolynomialsOperations as Polynomial,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import { firstTableRow } from "./firstTableRow";

/**
 * Isolate every interior crossing of a cubic `leader` over `[0, seconds]` with the
 * rising key column (`index % width === 0`) of a non-repeating table `rows`.
 *
 * Constant pieces have zero interior crossings; linear pieces skip keys at or outside
 * their monotonic endpoint span (with outward rounding guard).
 */
export function isolateTableBorders(
  leader: Float64Array,
  seconds: number,
  rows: Float64Array,
  width: number,
): readonly Polynomial.IGridRoot[] {
  const c1: number = leader[1]!;
  const c2: number = leader[2]!;
  const c3: number = leader[3]!;
  if (c1 === 0 && c2 === 0 && c3 === 0) return EMPTY_BORDERS;
  const origin: number = leader[0]!;
  const isLinear: boolean = c2 === 0 && c3 === 0;
  const { min, max } = Cubic.cubicHullBounds(
    Float64Array.of(0, c1, c2, c3),
    0,
    seconds,
  );
  const linearDelta: number = isLinear ? c1 * seconds : 0;
  const linearEnd: number = origin + linearDelta;
  const linearSafe: boolean =
    isLinear &&
    !AutoMovieGeometryMath.overflowsBinary64(linearDelta) &&
    !AutoMovieGeometryMath.overflowsBinary64(linearEnd);
  const borders: Polynomial.IGridRoot[] = [];
  for (
    let row: number = firstTableRow(rows, width, origin, min);
    row < rows.length;
    row += width
  ) {
    const level: number = rows[row]!;
    if (level - origin > max) break;
    if (linearSafe) {
      const pad: number =
        4 *
        Number.EPSILON *
        (Math.abs(origin) + Math.abs(linearDelta) + Math.abs(level));
      if (
        !AutoMovieGeometryMath.overflowsBinary64(pad) &&
        (c1 > 0
          ? level <= origin || level > linearEnd + pad
          : level >= origin || level < linearEnd - pad)
      )
        continue;
    }
    borders.push(...Polynomial.encloseCubicLevel(leader, seconds, level).interior);
  }
  return borders;
}

const EMPTY_BORDERS: readonly Polynomial.IGridRoot[] = [];
