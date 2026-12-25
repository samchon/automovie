import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * Tell what holds along a way before any moment has a second.
 *
 * The declared bounds order many moments alone. A statement counts when they prove that it
 * begins no later than the way and ends no earlier.
 */
export function clockWay(
  staging: IAutoMovieResolvedStaging,
  statement: number,
): IWayClock {
  const { from, to } = staging.statements[statement]!;
  const earlier: readonly (readonly [number, number])[] = orderMoments(staging);
  const later: readonly (readonly [number, number])[] = earlier.map(
    ([a, b]) => [b, a],
  );
  const untilFrom: ReadonlySet<number> = reach(later, from);
  const untilTo: ReadonlySet<number> = reach(later, to);
  const sinceFrom: ReadonlySet<number> = reach(earlier, from);
  const sinceTo: ReadonlySet<number> = reach(earlier, to);
  return {
    seconds: Float64Array.from(staging.moments, (_, moment) => {
      if (untilFrom.has(moment)) return sinceFrom.has(moment) ? 0 : -1;
      return untilTo.has(moment) && sinceTo.has(moment) ? 1 : 2;
    }),
    active: Int32Array.from(
      staging.statements.flatMap((one, number): readonly number[] => {
        const { type } = one.statement;
        if (type !== "relation" && type !== "goal" && type !== "path")
          return [];
        return untilFrom.has(one.from) && sinceTo.has(one.to) ? [number] : [];
      }),
    ),
  };
}

/** A clock that runs from 0 to 1 while one way is passed. */
interface IWayClock {
  /**
   * Second of each moment on this clock: 0 for the begin of the way, 1 for its end, -1 for
   * what comes before and 2 for everything else.
   */
  readonly seconds: Float64Array;

  /** Numbers of the relations and wishes that hold all along the way, itself included. */
  readonly active: Int32Array;
}

/** Pairs of moments of which the first is not later than the second one. */
function orderMoments(
  { moments, durations }: IAutoMovieResolvedStaging,
): readonly (readonly [number, number])[] {
  const pairs: (readonly [number, number])[] = [];
  // Moment 0 begins the staging and moment 1 ends it.
  moments.forEach(({ second, between }, moment): void => {
    pairs.push([0, moment], [moment, 1]);
    if (between !== null)
      pairs.push([between.from, moment], [moment, between.to]);
    if (second === null) return;
    moments.forEach((other, number): void => {
      if (other.second !== null && second <= other.second)
        pairs.push([moment, number]);
    });
  });
  for (const { from, to, least, most } of durations) {
    if (least >= 0) pairs.push([from, to]);
    if (most <= 0) pairs.push([to, from]);
  }
  return pairs;
}

/** All moments that a chain of pairs leads to, the first one included. */
function reach(
  pairs: readonly (readonly [number, number])[],
  first: number,
): ReadonlySet<number> {
  const found: Set<number> = new Set([first]);
  // A set that grows while it is walked shows each new entry once.
  for (const moment of found)
    for (const [a, b] of pairs) if (a === moment) found.add(b);
  return found;
}
