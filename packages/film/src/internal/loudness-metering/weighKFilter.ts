import { K_WEIGHTING_STAGE1_A } from "./K_WEIGHTING_STAGE1_A";
import { K_WEIGHTING_STAGE1_B } from "./K_WEIGHTING_STAGE1_B";
import { K_WEIGHTING_STAGE2_A } from "./K_WEIGHTING_STAGE2_A";

/*
 * Run one sample of one channel through both K-weighting stages, in direct form
 * I, updating that channel's state.
 */
export function weighKFilter(
  filter: Float64Array,
  channel: number,
  x: number,
): number {
  const s: number = channel * 8;
  const y1: number =
    K_WEIGHTING_STAGE1_B[0] * x +
    K_WEIGHTING_STAGE1_B[1] * filter[s]! +
    K_WEIGHTING_STAGE1_B[2] * filter[s + 1]! -
    K_WEIGHTING_STAGE1_A[1] * filter[s + 2]! -
    K_WEIGHTING_STAGE1_A[2] * filter[s + 3]!;
  filter[s + 1] = filter[s]!;
  filter[s] = x;
  filter[s + 3] = filter[s + 2]!;
  filter[s + 2] = y1;
  const y2: number =
    y1 -
    2 * filter[s + 4]! +
    filter[s + 5]! -
    K_WEIGHTING_STAGE2_A[1] * filter[s + 6]! -
    K_WEIGHTING_STAGE2_A[2] * filter[s + 7]!;
  filter[s + 5] = filter[s + 4]!;
  filter[s + 4] = y1;
  filter[s + 7] = filter[s + 6]!;
  filter[s + 6] = y2;
  return y2;
}
