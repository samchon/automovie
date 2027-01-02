import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { ITimeGroup } from "./ITimeGroup";

/**
 * Write the value of every component at a second and, when asked, its rate.
 *
 * Outside its times a curve has the value of its nearest end and the rate 0. A side
 * counts there too: the end is inside from the left and the begin from the right. A
 * later pass has the pieces of the first one and what was gained since.
 *
 * Adjacent seeks use the batch cursor. Longer seeks search the bucket's
 * bracket, which can contain every knot on an uneven clock.
 *
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation): O(1) bucketed and finger-cached curve evaluation.
 */
export function evaluateGroups(
  groups: readonly ITimeGroup[],
  second: number,
  side: AutoMovieCompilerSide,
  values: Float64Array,
  rates: Float64Array | null,
  cursor?: Int32Array,
): void {
  const isLeft: boolean = side === "left";
  for (let g: number = 0; g < groups.length; ++g) {
    const {
      clock = g,
      columns,
      at,
      times,
      passes,
      passLength,
      width,
      coefficients,
      rises,
      slots,
      bucketStart,
      invBucketWidth,
      invUniformStep = 0,
    } = groups[g]!;
    const last: number = times.length - 1;
    const t0: number = times[0]!;
    let piece: number;
    let pass: number;
    let seconds: number;
    let outside: boolean;

    const endSecond: number = passes > 1
      ? times[last]! + (passes - 1) * passLength
      : times[last]!;
    if (at !== undefined) {
      piece = 0;
      ({ pass, seconds, outside } = at);
    } else if (isLeft ? second <= t0 : second < t0) {
      piece = 0;
      pass = 0;
      seconds = 0;
      outside = true;
    } else if (isLeft ? endSecond < second : endSecond <= second) {
      piece = last - 1;
      pass = passes - 1;
      seconds = times[last]! - times[last - 1]!;
      outside = true;
    } else {
      outside = false;
      pass = passes > 1
        ? AutoMovieGeometryCubicPieceOperations.locateCurvePass(times, second, side, passes)
        : 0;
      // Individual pieces can have finite durations even when their sum overflows.
      const shift: number = pass === 0 ? 0 : pass * passLength;
      let pieceStart: number = 0;
      let havePieceStart: boolean = false;
      let found: number = -1;
      if (invUniformStep > 0) {
        // Checked O(1) uniform-clock arithmetic piece indexing.
        let p: number = Math.floor((second - shift - t0) * invUniformStep);
        if (p < 0) p = 0;
        else if (p >= last) p = last - 1;
        const pStart: number = times[p]! + shift;
        const pEnd: number = times[p + 1]! + shift;
        if (isLeft ? pStart < second && second <= pEnd : pStart <= second && second < pEnd) {
          found = p;
          pieceStart = pStart;
          havePieceStart = true;
        } else if (p > 0 && (isLeft ? second <= pStart : second < pStart)) {
          const prevStart: number = times[p - 1]! + shift;
          if (isLeft ? prevStart < second : prevStart <= second) {
            found = p - 1;
            pieceStart = prevStart;
            havePieceStart = true;
          }
        } else if (p + 1 < last) {
          const nextEnd: number = times[p + 2]! + shift;
          if (isLeft ? pEnd < second && second <= nextEnd : pEnd <= second && second < nextEnd) {
            found = p + 1;
            pieceStart = pEnd;
            havePieceStart = true;
          }
        }
      }
      if (found >= 0) {
        piece = found;
      } else {
        // Reject distant hints using the index before reading any cursor knots.
        let low: number = 0;
        let high: number = last;
        if (invBucketWidth > 0) {
          const local: number = second - shift - t0;
          let b: number = Math.floor(local * invBucketWidth);
          if (b < 0) b = 0;
          else if (b >= last) b = last - 1;
          low = bucketStart[b]!;
          high = Math.min(last, bucketStart[b + 1]! + 1);
        }
        if (cursor !== undefined) {
          const c: number = cursor[clock]!;
          if (c >= low && c < high) {
            const cStart: number = times[c]! + shift;
            const cEnd: number = times[c + 1]! + shift;
            if (
              isLeft ? cStart < second && second <= cEnd : cStart <= second && second < cEnd
            ) {
              found = c;
              pieceStart = cStart;
              havePieceStart = true;
            } else if (c > 0 && (isLeft ? second <= cStart : second < cStart)) {
              const previous: number = times[c - 1]! + shift;
              if (isLeft ? previous < second : previous <= second) {
                found = c - 1;
                pieceStart = previous;
                havePieceStart = true;
              }
            } else if (c + 1 < last) {
              const nEnd: number = times[c + 2]! + shift;
              if (
                isLeft ? cEnd < second && second <= nEnd : cEnd <= second && second < nEnd
              ) {
                found = c + 1;
                pieceStart = cEnd;
                havePieceStart = true;
              }
            }
          }
        }
        if (found >= 0) {
          piece = found;
        } else {
          if (invBucketWidth > 0) {
            // Guard boundary rounding against shift/bucket edge.
            if (
              low > 0 &&
              (isLeft ? times[low]! + shift >= second : times[low]! + shift > second)
            )
              low = 0;
            if (
              high < last &&
              (isLeft ? times[high]! + shift < second : times[high]! + shift <= second)
            )
              high = last;
          }
          while (high - low > 1) {
            const middle: number = low + Math.floor((high - low) / 2);
            const midSecond: number = times[middle]! + shift;
            if (isLeft ? midSecond < second : midSecond <= second) low = middle;
            else high = middle;
          }
          piece = low;
        }
      }
      if (cursor !== undefined) cursor[clock] = piece;
      if (!havePieceStart) pieceStart = times[piece]! + shift;
      seconds = second > pieceStart ? second - pieceStart : 0;
    }

    const base: number = 4 * width * piece;
    const count: number = columns?.length ?? width;
    for (let index: number = 0; index < count; ++index) {
      const component: number = columns ? columns[index]! : index;
      const first: number = base + 4 * component;
      const k0: number = coefficients[first]!;
      const k1: number = coefficients[first + 1]!;
      const k2: number = coefficients[first + 2]!;
      const k3: number = coefficients[first + 3]!;
      const slot: number = slots[component]!;
      values[slot] =
        k0 + seconds * (k1 +
        seconds * (k2 +
        seconds * k3)) + pass * rises[component]!;
      if (rates !== null) {
        if (outside) {
          rates[slot] = 0;
          continue;
        }
        // A finite piece can outlast the range of 3 * seconds even for a tiny cubic term.
        const triple: number = 3 * seconds;
        const cubic: number = triple === Infinity && seconds < Infinity
          ? 3 * k3 * seconds
          : triple * k3;
        rates[slot] = k1 + seconds * (2 * k2 + cubic);
      }
    }
  }
}
