import type { AutoMovieStagingRank } from "@automovie/interface";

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
  const ranks: readonly AutoMovieStagingRank[] = [...new Set([...a, ...b].map((
    { rank },
  ) => rank))].sort(
    (one, other) => one < other ? -1 : 1,
  );
  for (const rank of ranks) {
    const one: readonly number[] = missesOf(a, rank);
    const other: readonly number[] = missesOf(b, rank);
    for (
      let index: number = 0;
      index < Math.max(one.length, other.length);
      ++index
    ) {
      const [left, right]: readonly [number, number] = [
        one[index] ?? 0,
        other[index] ?? 0,
      ];
      if (left !== right) return left < right ? -1 : 1;
    }
  }
  return 0;
}

function missesOf(
  score: IMovementScore,
  rank: AutoMovieStagingRank,
): readonly number[] {
  return score.find((one) => one.rank === rank)?.misses ?? [];
}
