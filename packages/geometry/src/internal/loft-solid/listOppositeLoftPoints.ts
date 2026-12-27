import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ICubicKnotWeights } from "./ICubicKnotWeights";
import { crossLoftOutline } from "./crossLoftOutline";
import { measureLoftOutline } from "./measureLoftOutline";
import { prepareCubicKnots } from "./prepareCubicKnots";

/**
 * List the place opposite every point of a closed sketch, half its length round
 * on its cubic, and the point nearest to each.
 */
export function listOppositeLoftPoints(
  row: readonly AutoMovieVector3Tuple[], corners: readonly number[],
): { place: AutoMovieVector3Tuple; nearest: number }[] {
  const m: number = row.length;
  const lengths: number[] = measureLoftOutline(row);
  if (lengths[m] === 0)
    return row.map((place, nearest) => ({ place, nearest }));
  const across: [number, number][] = row.map((_, j) =>
    crossLoftOutline(lengths, [j, 0]),
  );
  const between: boolean = across.some(([, share]) => share > 0);
  const weights: ICubicKnotWeights | null = between
    ? prepareCubicKnots(lengths.slice(0, m), lengths[m]!, corners).weigh(
        across,
        false,
      )
    : null;
  return across.map(([i, share], j) => ({
    nearest: share < 0.5 ? i : (i + 1) % m,
    place: weights && share > 0
      ? [0, 1, 2].map((a) => row.reduce((sum, p, k) => sum + weights.value[j]![k]! * p[a]!, 0)) as AutoMovieVector3Tuple
      : row[i]!,
  }));
}
