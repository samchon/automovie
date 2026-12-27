import type { IMovementScore } from "./IMovementScore";

/**
 * Compare two movements by what they miss.
 *
 * The strongest rank decides, and within it the first entry in which both differ. So nothing
 * gained in a weaker rank pays for a loss in a stronger one, and a miss that both have alike
 * hides nothing behind it.
 *
 * @returns Below 0 when the first is better, above 0 when the second is, else 0.
 */
export function compareScores(a: IMovementScore, b: IMovementScore): number {
  // Each rank occurs once, strongest first, and contains a positive miss.
  // After an equal prefix a rank on just one side makes that side worse.
  for (let i = 0; i < Math.min(a.length, b.length); ++i) {
    const { rank, misses } = a[i]!;
    const { rank: other, misses: against } = b[i]!;
    if (rank !== other) return rank < other ? 1 : -1;
    for (let j = 0; j < Math.min(misses.length, against.length); ++j)
      if (misses[j] !== against[j]) return misses[j]! < against[j]! ? -1 : 1;
    if (misses.length !== against.length)
      return misses.length < against.length ? -1 : 1;
  }
  return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
}
