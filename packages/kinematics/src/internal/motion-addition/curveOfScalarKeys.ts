import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import { scalarPieces } from "./scalarPieces";

/**
 * Write scalar keys without sorting when their finite seconds already increase strictly.
 * Otherwise the last key at each second supplies both its value and its rate.
 */
export function curveOfScalarKeys(
  keys: readonly AutoMovieKinematicsNumberWriting.IKey[],
  seconds: readonly number[],
): IAutoMovieStagedCurve | number | null {
  let finiteCount: number = 0;
  let lastSecond: number = -Infinity;
  let sortedStrict: boolean = true;
  let onlyIndex: number = -1;
  for (let i: number = 0; i < keys.length; ++i) {
    const second: number = seconds[i]!;
    if (!Number.isFinite(second)) continue;
    if (finiteCount > 0 && !(second > lastSecond)) sortedStrict = false;
    lastSecond = second;
    ++finiteCount;
    if (finiteCount === 1) onlyIndex = i;
  }
  if (finiteCount === 0) return null;
  if (finiteCount === 1) return keys[onlyIndex]!.value;

  if (sortedStrict) {
    const times = new Float64Array(finiteCount);
    const values = new Float64Array(finiteCount);
    const givenRates = new Float64Array(finiteCount);
    const hasRate = new Uint8Array(finiteCount);
    let at: number = 0;
    for (let i: number = 0; i < keys.length; ++i) {
      const second: number = seconds[i]!;
      if (!Number.isFinite(second)) continue;
      const key = keys[i]!;
      times[at] = second;
      values[at] = key.value;
      const rate = key.rate;
      if (rate !== undefined && rate !== null) {
        hasRate[at] = 1;
        givenRates[at] = rate;
      }
      ++at;
    }
    return buildScalarMonotoneCubic(times, values, givenRates, hasRate);
  }

  // Deduplicate equal seconds (later key wins) and sort rising.
  const byTime = new Map<number, number>();
  for (let i: number = 0; i < keys.length; ++i) {
    const second: number = seconds[i]!;
    if (Number.isFinite(second)) byTime.set(second, i);
  }
  const count: number = byTime.size;
  if (count === 1) return keys[byTime.values().next().value!]!.value;
  const order: number[] = Array.from(byTime.values()).sort(
    (a, b) => seconds[a]! - seconds[b]!,
  );
  const times = new Float64Array(count);
  const values = new Float64Array(count);
  const givenRates = new Float64Array(count);
  const hasRate = new Uint8Array(count);
  for (let i: number = 0; i < count; ++i) {
    const idx: number = order[i]!;
    const key = keys[idx]!;
    times[i] = seconds[idx]!;
    values[i] = key.value;
    const rate = key.rate;
    if (rate !== undefined && rate !== null) {
      hasRate[i] = 1;
      givenRates[i] = rate;
    }
  }
  return buildScalarMonotoneCubic(times, values, givenRates, hasRate);
}

/** Limit inferred Hermite tangents in one dimension, retaining every stated rate. */
function buildScalarMonotoneCubic(
  times: Float64Array,
  values: Float64Array,
  givenRates: Float64Array,
  hasRate: Uint8Array,
): IAutoMovieStagedCurve {
  const count: number = times.length;
  const last: number = count - 1;
  const slopes = new Float64Array(last);
  for (let i: number = 0; i < last; ++i)
    slopes[i] = (values[i + 1]! - values[i]!) / (times[i + 1]! - times[i]!);

  const limited = new Float64Array(count);
  const limit = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    limit[i] = 1;
    limited[i] = hasRate[i]!
      ? givenRates[i]!
      : i === 0 || i === last
        ? 0
        : (slopes[i - 1]! + slopes[i]!) / 2;
  }

  for (let i: number = 0; i < last; ++i) {
    const c: number = slopes[i]!;
    if (c === 0) continue;
    // A subnormal slope can have an infinite reciprocal and finite ratios.
    const left = limited[i]! / c;
    const right = limited[i + 1]! / c;
    if (left < 0) limited[i] = 0;
    if (right < 0) limited[i + 1] = 0;
    const alpha = Math.max(0, left);
    const beta = Math.max(0, right);
    const denomA: number = 2 * alpha + beta;
    const denomB: number = alpha + 2 * beta;
    const scale: number = Math.min(
      1,
      denomA > 0 ? 3 / denomA : 1,
      denomB > 0 ? 3 / denomB : 1,
    );
    if (scale < limit[i]!) limit[i] = scale;
    if (scale < limit[i + 1]!) limit[i + 1] = scale;
  }

  for (let i: number = 0; i < count; ++i) {
    if (hasRate[i]!) {
      limited[i] = givenRates[i]!;
    } else if (
      (i > 0 && slopes[i - 1] === 0) ||
      (i < last && slopes[i] === 0)
    ) {
      limited[i] = 0;
    } else if (limit[i]! < 1) {
      limited[i] = limited[i]! * limit[i]!;
    }
  }

  const coefficients = new Float64Array(4 * last);
  for (let piece: number = 0; piece < last; ++piece)
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients,
      4 * piece,
      times[piece + 1]! - times[piece]!,
      values[piece]!,
      limited[piece]!,
      values[piece + 1]!,
      limited[piece + 1]!,
    );
  return scalarPieces(times, coefficients);
}
