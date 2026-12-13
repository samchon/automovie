import type { AutoMovieSkinJoint } from "@automovie/interface";

/**
 * Project nonnegative joint scores into `slots` (4 or 8) slots before packing.
 *
 * Derived from Martins and Astudillo (2016), sparsemax, Proposition 1.
 * For the `(slots + 1)`-th score t and S = sum(max(w - t, 0)), the projection
 * of w/S onto the probability simplex has threshold t/S. Subtract t here and
 * let the packer normalize the surviving scores. When `slots + 1` maxima tie,
 * S vanishes. Keep the scores for the packer's deterministic, mirror-aware
 * selection (docs/sources/sparsemax.md).
 *
 * @param weights Accumulated joint scores, updated in place.
 * @param largest At least `slots + 1` entries reused across all vertices in a batch.
 * @param slots Target influence slot count (default 4).
 */
export function projectHumanSkinWeights(
  weights: Map<AutoMovieSkinJoint, number>,
  largest: Float64Array,
  slots: number = 4,
): void {
  if (weights.size <= slots) return;
  largest.fill(0, 0, slots + 1);
  for (const weight of weights.values()) {
    if (weight <= largest[slots]!) continue;
    let at: number = slots;
    while (at > 0 && largest[at - 1]! < weight) {
      largest[at] = largest[at - 1]!;
      --at;
    }
    largest[at] = weight;
  }
  const cutoff: number = largest[slots]!;
  const spread: number = largest[0]! - cutoff;
  // Keep the largest excess at one even if every score nearly ties.
  if (cutoff > 0 && spread > 0)
    for (const [joint, weight] of weights)
      if (weight > cutoff) weights.set(joint, (weight - cutoff) / spread);
      else weights.delete(joint);
}
