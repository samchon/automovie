import type { IKWeighting } from "./prepareKWeighting";

/*
 * Run one sample of one channel through both K-weighting stages, in direct form
 * I, updating that channel's state.
 */
export function weighKFilter(
  filter: Float64Array,
  { shelfB, shelfA, highPassA }: IKWeighting,
  channel: number,
  x: number,
): number {
  const s: number = channel * 8;
  const y1: number =
    shelfB[0] * x +
    shelfB[1] * filter[s]! +
    shelfB[2] * filter[s + 1]! -
    shelfA[0] * filter[s + 2]! -
    shelfA[1] * filter[s + 3]!;
  filter[s + 1] = filter[s]!;
  filter[s] = x;
  filter[s + 3] = filter[s + 2]!;
  filter[s + 2] = y1;
  const y2: number =
    y1 -
    2 * filter[s + 4]! +
    filter[s + 5]! -
    highPassA[0] * filter[s + 6]! -
    highPassA[1] * filter[s + 7]!;
  filter[s + 5] = filter[s + 4]!;
  filter[s + 4] = y1;
  filter[s + 7] = filter[s + 6]!;
  filter[s + 6] = y2;
  return y2;
}
