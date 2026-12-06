import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";

/**
 * One inequality, `weights . x[indices] >= value`.
 */
export function inequalityXpbdSupportCascade(
  place: AutoMovieEngineXpbdSupportRows.WarmPlace,
  indices: number[],
  weights: number[],
  value: number,
): AutoMovieEngineXpbdSupportRows.IInequality {
  return { place, row: { indices, weights, value } };
}
