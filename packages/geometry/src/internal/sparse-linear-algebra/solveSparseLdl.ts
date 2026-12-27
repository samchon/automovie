import type { ISparseLdl } from "./ISparseLdl";

/**
 * Solve one factored matrix for several loads at once.
 *
 * The loads of a row stand side by side, so each entry of the factor is read once for all of
 * them. Every channel takes the same steps whatever stands beside it.
 *
 * @param load `channels` values for each row, which stay as they are.
 * @returns The answers in the same layout.
 */
export function solveSparseLdl(
  factor: ISparseLdl,
  load: Float64Array,
  channels: number,
): Float64Array {
  const { order, starts, rows, values, inverses }: ISparseLdl = factor;
  const n: number = order.length;
  const work: Float64Array = new Float64Array(n * channels);
  for (let i: number = 0; i < n; ++i)
    for (let c: number = 0; c < channels; ++c)
      work[i * channels + c] = load[order[i]! * channels + c]!;
  if (channels === 8) sweepEight(factor, work);
  else {
    for (let i: number = 0; i < n; ++i) {
      const own: number = i * channels;
      for (let p: number = starts[i]!; p < starts[i + 1]!; ++p) {
        const value: number = values[p]!;
        const other: number = rows[p]! * channels;
        for (let c: number = 0; c < channels; ++c)
          work[other +
          c]! -= value * work[own +
          c]!;
      }
      for (let c: number = 0; c < channels; ++c) work[own + c]! *= inverses[i]!;
    }
    for (let i: number = n - 1; i >= 0; --i) {
      const own: number = i * channels;
      for (let p: number = starts[i]!; p < starts[i + 1]!; ++p) {
        const value: number = values[p]!;
        const other: number = rows[p]! * channels;
        for (let c: number = 0; c < channels; ++c)
          work[own +
          c]! -= value * work[other +
          c]!;
      }
    }
  }
  const answer: Float64Array = new Float64Array(n * channels);
  for (let i: number = 0; i < n; ++i)
    for (let c: number = 0; c < channels; ++c)
      answer[order[i]! * channels + c] = work[i * channels + c]!;
  return answer;
}

/** Both sweeps for eight channels, which stay in registers along a column of the factor. */
function sweepEight(
  { order, starts, rows, values, inverses }: ISparseLdl,
  work: Float64Array,
): void {
  const n: number = order.length;
  for (let i: number = 0; i < n; ++i) {
    const own: number = i * 8;
    const w0: number = work[own]!, w1: number = work[own + 1]!;
    const w2: number = work[own + 2]!, w3: number = work[own + 3]!;
    const w4: number = work[own + 4]!, w5: number = work[own + 5]!;
    const w6: number = work[own + 6]!, w7: number = work[own + 7]!;
    const end: number = starts[i + 1]!;
    for (let p: number = starts[i]!; p < end; ++p) {
      const value: number = values[p]!;
      const other: number = rows[p]! * 8;
      work[other]! -= value * w0;
      work[other + 1]! -= value * w1;
      work[other + 2]! -= value * w2;
      work[other + 3]! -= value * w3;
      work[other + 4]! -= value * w4;
      work[other + 5]! -= value * w5;
      work[other + 6]! -= value * w6;
      work[other + 7]! -= value * w7;
    }
    const inverse: number = inverses[i]!;
    work[own] = w0 * inverse;
    work[own + 1] = w1 * inverse;
    work[own + 2] = w2 * inverse;
    work[own + 3] = w3 * inverse;
    work[own + 4] = w4 * inverse;
    work[own + 5] = w5 * inverse;
    work[own + 6] = w6 * inverse;
    work[own + 7] = w7 * inverse;
  }
  for (let i: number = n - 1; i >= 0; --i) {
    const own: number = i * 8;
    let w0: number = work[own]!, w1: number = work[own + 1]!;
    let w2: number = work[own + 2]!, w3: number = work[own + 3]!;
    let w4: number = work[own + 4]!, w5: number = work[own + 5]!;
    let w6: number = work[own + 6]!, w7: number = work[own + 7]!;
    const end: number = starts[i + 1]!;
    for (let p: number = starts[i]!; p < end; ++p) {
      const value: number = values[p]!;
      const other: number = rows[p]! * 8;
      w0 -= value * work[other]!;
      w1 -= value * work[other + 1]!;
      w2 -= value * work[other + 2]!;
      w3 -= value * work[other + 3]!;
      w4 -= value * work[other + 4]!;
      w5 -= value * work[other + 5]!;
      w6 -= value * work[other + 6]!;
      w7 -= value * work[other + 7]!;
    }
    work[own] = w0;
    work[own + 1] = w1;
    work[own + 2] = w2;
    work[own + 3] = w3;
    work[own +
      4] =
      w4;
    work[own +
      5] =
      w5;
    work[own +
      6] =
      w6;
    work[own +
      7] =
      w7;
  }
}
