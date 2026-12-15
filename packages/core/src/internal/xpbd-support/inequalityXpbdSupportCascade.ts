import type { AutoMovieCoreXpbdSupportRows } from "../../physics/contact/AutoMovieCoreXpbdSupportRows";

/**
 * One inequality, `weights . x[indices] >= value`.
 */
export function inequalityXpbdSupportCascade(
  place: AutoMovieCoreXpbdSupportRows.WarmPlace,
  indices: number[],
  weights: number[],
  value: number,
): AutoMovieCoreXpbdSupportRows.IInequality {
  return { place, row: { indices, weights, value } };
}
