import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";

/**
 * The seconds that every moment lies at least after one of them, by the bounds alone.
 *
 * It is the longest way through the bounds (Bellman and Ford). A greatest duration is a least
 * one backwards, and a stated second is an exact distance from the begin of the staging. A
 * moment at a share lies at least at that share of what is known of both. Negative infinity
 * says that nothing is known. Bounds that contradict each other end after as many rounds as
 * there are moments, because `AutoMovieKinematicsMomentTimes` reports them.
 */
export function leastDistances(
  moments: readonly IAutoMovieResolvedMoment[],
  durations: readonly IAutoMovieResolvedDuration[],
  source: number,
): Float64Array {
  const distances: Float64Array = new Float64Array(moments.length).fill(
    -Infinity,
  );
  distances[source] = 0;
  let moved: boolean = true;
  for (let round: number = 0; moved && round < moments.length; ++round) {
    moved = false;
    for (const { from, to, least, most } of durations) {
      raise(to, distances[from]! + least);
      raise(from, distances[to]! - most);
    }
    moments.forEach(({ second, between }, moment: number): void => {
      if (second !== null) {
        raise(moment, distances[0]! + second);
        raise(0, distances[moment]! - second);
      }
      if (between !== null)
        raise(moment, (1 - between.share) * distances[between.from]! + between.share * distances[between.to]!);
    });
  }
  return distances;

  function raise(moment: number, distance: number): void {
    if (distance > distances[moment]!) {
      distances[moment] = distance;
      moved = true;
    }
  }
}
