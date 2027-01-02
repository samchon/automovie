import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ITimeGroup } from "./ITimeGroup";
import { equalNumbers } from "./equalNumbers";
import { isStill } from "./isStill";
import type { momentWithin } from "./momentWithin";

/**
 * Lay the curves with equal times and as many passes beside each other.
 *
 * A curve of constant pieces without a rate or a rise is a number: it goes into `still` and is
 * never evaluated.
 *
 * @param curves All curves of the motion.
 * @param places Where the first component of each curve lies in the values, -1 for one
 *   that is left out.
 * @param still The values, into which the constants are written.
 * @param only The only moment that is read, or `null`. Only the piece at this moment is laid.
 */
export function groupCurves(
  curves: readonly IAutoMovieStagedCurve[],
  places: Int32Array,
  still: Float64Array,
  only: ReturnType<typeof momentWithin> | null = null,
): readonly ITimeGroup[] {
  if (only !== null) {
    const groups: ITimeGroup[] = [];
    for (let index = 0; index < places.length; ++index) {
      const place = places[index]!;
      if (place < 0) continue;
      const { times, repeats, coefficients, width } = curves[index]!;
      const passes = repeats?.count ?? 1;
      const at = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
        times,
        only.second,
        only.side,
        passes,
      );
      const first = 4 * width * at.piece;
      const piece = coefficients.subarray(first, first + 4 * width);
      // A constant segment of a moving curve still goes through the cubic.
      // Only the sign of zero can distinguish that reading from a direct copy.
      if (
        isStill(piece, width) &&
        (!repeats ||
        repeats.rise.every((rise) => rise === 0))
      ) {
        const signed = piece.some(isNegativeZero) ||
          coefficients.subarray(0, 4 * width).some(isNegativeZero);
        if (!signed || isStill(coefficients, width)) {
          const values = signed ? coefficients : piece;
          for (let c = 0; c < width; ++c) still[place + c] = values[4 * c]!;
          continue;
        }
      }
      groups.push({
        at,
        times: times.subarray(at.piece, at.piece + 2),
        passes,
        passLength: times[times.length - 1]! - times[0]!,
        width,
        coefficients: piece,
        rises: repeats?.rise ?? new Float64Array(width),
        slots: Int32Array.from({ length: width }, (_, i) => place + i),
        bucketStart: EMPTY_BUCKETS,
        invBucketWidth: 0,
        invUniformStep: 0,
      });
    }
    return groups;
  }
  const buckets = new Map<string, number | Map<string, number[][]>>();
  for (let number: number = 0; number < curves.length; ++number) {
    const place: number = places[number]!;
    if (place < 0) continue;
    const { times, width, coefficients, repeats } = curves[number]!;
    if (
      isStill(coefficients, width) &&
      (!repeats ||
      repeats.rise.every((one) => one === 0))
    ) {
      for (let c = 0; c < width; ++c) still[place + c] = coefficients[4 * c]!;
      continue;
    }
    const key: string = `${passesOf(curves[number]!)} ${times.length} ${times[0]!} ${times[times.length >> 1]!} ${times[times.length - 1]!}`;
    let series = buckets.get(key);
    if (series === undefined) {
      buckets.set(key, number);
      continue;
    }
    // Only a collision on the short key calls for distinguishing interior knots.
    if (typeof series === "number") {
      const initial = curves[series]!.times;
      const label = initial.length <= 3 ? "" : initial.join(",");
      series = new Map([[label, [[series]]]]);
      buckets.set(key, series);
    }
    const row: string = times.length <= 3 ? "" : times.join(",");
    let bucket = series.get(row);
    if (!bucket) series.set(row, (bucket = []));
    const group: number[] | undefined = bucket.find((one) =>
      equalNumbers(curves[one[0]!]!.times, times),
    );
    if (group) group.push(number);
    else bucket.push([number]);
  }
  return [...buckets.values()].flatMap((series) =>
    typeof series === "number" ? [[series]] : [...series.values()].flat()).map(
    (numbers) => layGroup(curves, places, numbers),
  );
}

function layGroup(
  curves: readonly IAutoMovieStagedCurve[],
  places: Int32Array,
  numbers: readonly number[],
): ITimeGroup {
  const first = curves[numbers[0]!]!;
  const times = first.times;
  const width: number = numbers.reduce(
    (sum, number) => sum + curves[number]!.width,
    0,
  );
  // A solitary curve is already interleaved. Keep the player's own snapshot.
  const coefficients = numbers.length === 1
    ? first.coefficients.slice()
    : new Float64Array(4 * width * (times.length - 1));
  const rises: Float64Array = new Float64Array(width);
  const slots: Int32Array = new Int32Array(width);
  let column: number = 0;
  for (const number of numbers) {
    const own: IAutoMovieStagedCurve = curves[number]!;
    if (own.repeats) rises.set(own.repeats.rise, column);
    for (let component: number = 0; component < own.width; ++component)
      slots[column +
      component] = places[number]! + component;
    if (numbers.length > 1) {
      // Copy each cubic into the snapshot without a temporary view per piece.
      const source = own.coefficients;
      let from = 0;
      for (let piece: number = 0; piece < times.length - 1; ++piece) {
        let to = 4 * (width * piece + column);
        for (let component: number = 0; component < own.width; ++component) {
          coefficients[to++] = source[from++]!;
          coefficients[to++] = source[from++]!;
          coefficients[to++] = source[from++]!;
          coefficients[to++] = source[from++]!;
        }
      }
    }
    column += own.width;
  }
  const pieceCount: number = times.length - 1;
  const passLength: number = times[pieceCount]! - times[0]!;
  let bucketStart: Int32Array = EMPTY_BUCKETS;
  // A positive duration can still be too short for a finite reciprocal.
  // At the first knot, multiplying zero by infinity would lose the bucket.
  const inverse: number = pieceCount >= 4 && passLength > 0 ? pieceCount / passLength : 0;
  const finiteInverse: number = inverse === Infinity ? 0 : inverse;
  let invUniformStep: number = 0;
  let invBucketWidth: number = 0;
  if (finiteInverse > 0) {
    const t0: number = times[0]!;
    const tLast: number = times[pieceCount]!;
    const step: number = passLength / pieceCount;
    const tol: number = 1e-12 * Math.max(1, Math.abs(t0), Math.abs(tLast));
    let uniform: boolean = true;
    for (let i: number = 1; i < pieceCount; ++i) {
      if (Math.abs(times[i]! - (t0 + i * step)) > tol) {
        uniform = false;
        break;
      }
    }
    if (uniform) {
      invUniformStep = finiteInverse;
    } else {
      invBucketWidth = finiteInverse;
      const bucketCount: number = pieceCount;
      bucketStart = new Int32Array(bucketCount + 1);
      let piece: number = 0;
      for (let b: number = 0; b < bucketCount; ++b) {
        const bStart: number = t0 + (b * passLength) / bucketCount;
        while (piece + 1 < pieceCount && times[piece + 1]! <= bStart) ++piece;
        bucketStart[b] = piece;
      }
      bucketStart[bucketCount] = pieceCount - 1;
    }
  }
  return {
    times,
    passes: passesOf(first),
    passLength,
    width,
    coefficients,
    rises,
    slots,
    bucketStart,
    invBucketWidth,
    invUniformStep,
  };
}

const EMPTY_BUCKETS: Int32Array = new Int32Array(0);

function passesOf({ repeats }: IAutoMovieStagedCurve): number {
  return repeats?.count ?? 1;
}

function isNegativeZero(value: number): boolean {
  return Object.is(value, -0);
}
