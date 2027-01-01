import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * Prepare a request-scoped reader for a fixed set of scalar coordinate curves that shares one
 * knot-piece location (with monotonic cursor acceleration) across all non-repeating scalar curves
 * sharing the same `times` array, preserving exact `readStagedCurve` IEEE-754 output bits.
 *
 * Curves that repeat or have `width !== 1` fall back directly to `Cubic.readStagedCurve`.
 */
export function prepareScalarCurveGroupReader(
  indices: readonly number[],
  curves: readonly IAutoMovieStagedCurve[],
): (
  second: number,
  side: AutoMovieCompilerSide,
  values: Float64Array,
  rates: Float64Array | null,
) => void {
  const byTimes: Map<Float64Array, { indices: number[]; curves: IAutoMovieStagedCurve[] }> =
    new Map();
  const fallbackIndices: number[] = [];
  const fallbackCurves: IAutoMovieStagedCurve[] = [];

  for (let i: number = 0; i < curves.length; ++i) {
    const curve: IAutoMovieStagedCurve = curves[i]!;
    const index: number = indices[i]!;
    if (curve.repeats === undefined && curve.width === 1 && curve.times.length >= 2) {
      let bucket = byTimes.get(curve.times);
      if (bucket === undefined) {
        bucket = { indices: [], curves: [] };
        byTimes.set(curve.times, bucket);
      }
      bucket.indices.push(index);
      bucket.curves.push(curve);
    } else {
      fallbackIndices.push(index);
      fallbackCurves.push(curve);
    }
  }

  const groups: ITimeGroup[] = [];
  for (const [times, bucket] of byTimes) {
    groups.push({
      times,
      last: times.length - 1,
      indices: Int32Array.from(bucket.indices),
      curves: bucket.curves,
      cursor: 0,
    });
  }
  const fbIndices: Int32Array = Int32Array.from(fallbackIndices);
  const groupCount: number = groups.length;
  const fbCount: number = fallbackCurves.length;

  return function readGrouped(
    second: number,
    side: AutoMovieCompilerSide,
    values: Float64Array,
    rates: Float64Array | null,
  ): void {
    const isLeft: boolean = side === "left";
    for (let g: number = 0; g < groupCount; ++g) {
      const group: ITimeGroup = groups[g]!;
      const times: Float64Array = group.times;
      const last: number = group.last;
      const cursor: number = group.cursor;
      const start: number = times[cursor]!;
      let piece: number = -1;
      let u: number = 0;
      let outside: boolean = false;
      // A hit needs only the current pair of knots. On a miss, only the
      // endpoint in the direction of travel can supply an outside hold.
      if (isLeft ? start < second : start <= second) {
        const end: number = times[cursor + 1]!;
        if (isLeft ? end >= second : end > second) {
          piece = cursor;
          u = Math.max(0, second - start);
        } else {
          const lastTime: number = cursor + 1 === last ? end : times[last]!;
          if (isLeft ? lastTime < second : lastTime <= second) {
            piece = last - 1;
            u = lastTime - (piece === cursor ? start : times[piece]!);
            outside = true;
          } else if (cursor + 1 < last) {
            const next: number = cursor + 2 === last ? lastTime : times[cursor + 2]!;
            if (isLeft ? next >= second : next > second) {
              piece = cursor + 1;
              group.cursor = piece;
              u = Math.max(0, second - end);
            }
          }
        }
      } else {
        const firstTime: number = cursor === 0 ? start : times[0]!;
        if (isLeft ? firstTime >= second : firstTime > second) {
          piece = 0;
          outside = true;
        }
      }
      if (piece < 0) {
        let low: number = 0;
        let high: number = last;
        while (high - low > 1) {
          const middle: number = low + ((high - low) >> 1);
          if (isLeft ? times[middle]! < second : times[middle]! <= second)
            low = middle;
          else high = middle;
        }
        piece = low;
        group.cursor = piece;
        u = Math.max(0, second - times[piece]!);
      }
      const coeffOff: number = 4 * piece;
      const atTerminal: boolean = outside && u > 0;
      const gIndices: Int32Array = group.indices;
      const gCurves: readonly IAutoMovieStagedCurve[] = group.curves;
      const count: number = gIndices.length;
      if (rates !== null) {
        if (outside) {
          for (let j: number = 0; j < count; ++j) {
            const curve: IAutoMovieStagedCurve = gCurves[j]!;
            const idx: number = gIndices[j]!;
            const c: Float64Array = curve.coefficients;
            values[idx] =
              (atTerminal && curve.terminal !== undefined
                ? curve.terminal[0]!
                : ((c[coeffOff + 3]! * u + c[coeffOff + 2]!) * u + c[coeffOff + 1]!) * u +
                  c[coeffOff]!) + 0;
            rates[idx] = 0;
          }
        } else {
          for (let j: number = 0; j < count; ++j) {
            const idx: number = gIndices[j]!;
            const c: Float64Array = gCurves[j]!.coefficients;
            values[idx] =
              (((c[coeffOff + 3]! * u + c[coeffOff + 2]!) * u + c[coeffOff + 1]!) * u +
                c[coeffOff]!) + 0;
            rates[idx] =
              (3 * c[coeffOff + 3]! * u + 2 * c[coeffOff + 2]!) * u + c[coeffOff + 1]!;
          }
        }
      } else if (atTerminal) {
        for (let j: number = 0; j < count; ++j) {
          const curve: IAutoMovieStagedCurve = gCurves[j]!;
          const idx: number = gIndices[j]!;
          const c: Float64Array = curve.coefficients;
          values[idx] =
            (curve.terminal !== undefined
              ? curve.terminal[0]!
              : ((c[coeffOff + 3]! * u + c[coeffOff + 2]!) * u + c[coeffOff + 1]!) * u +
                c[coeffOff]!) + 0;
        }
      } else {
        for (let j: number = 0; j < count; ++j) {
          const idx: number = gIndices[j]!;
          const c: Float64Array = gCurves[j]!.coefficients;
          values[idx] =
            (((c[coeffOff + 3]! * u + c[coeffOff + 2]!) * u + c[coeffOff + 1]!) * u +
              c[coeffOff]!) + 0;
        }
      }
    }
    for (let f: number = 0; f < fbCount; ++f) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        fallbackCurves[f]!,
        second,
        side,
        values,
        rates,
        fbIndices[f]!,
      );
    }
  };
}

interface ITimeGroup {
  readonly times: Float64Array;
  readonly last: number;
  readonly indices: Int32Array;
  readonly curves: readonly IAutoMovieStagedCurve[];
  cursor: number;
}
