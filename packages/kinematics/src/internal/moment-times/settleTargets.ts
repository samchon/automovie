import type { IMomentEdge } from "./IMomentEdge";
import { relaxMoments } from "./relaxMoments";

/**
 * The earliest seconds that meet every bound and lie at their targets or after them.
 *
 * A target behind the latest second that the known moments allow is cut to it. That
 * latest second meets every bound itself, so an answer always exists.
 *
 * @param known Second of each moment that stands still, `null` for the others.
 * @param targets Wanted second of each other moment, `null` for one that wants none.
 * @returns Seconds of all moments. One that nothing holds has negative infinity.
 */
export function settleTargets(
  edges: readonly IMomentEdge[],
  known: readonly (number | null)[],
  targets: readonly (number | null)[],
  slack: number,
): Float64Array {
  const forward: IMomentEdge[][] = known.map((): IMomentEdge[] => []);
  const backward: IMomentEdge[][] = known.map((): IMomentEdge[] => []);
  for (const edge of edges) {
    forward[edge.from].push(edge);
    backward[edge.to].push({ ...edge, from: edge.to, to: edge.from });
  }
  // Counted back from 0, the latest second of a moment is a longest way like the earliest one.
  const latest: Float64Array = Float64Array.from(
    known,
    (second: number | null): number => second === null ? -Infinity : -second,
  );
  relaxMoments(backward, 0, latest, slack);
  const seconds: Float64Array = Float64Array.from(known, (
    second: number | null,
    moment: number,
  ): number =>
    second ?? Math.min(targets[moment] ?? -Infinity, -latest[moment]));
  relaxMoments(forward, 0, seconds, slack);
  return seconds;
}
