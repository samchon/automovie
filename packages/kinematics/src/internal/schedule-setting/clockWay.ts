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
  const { earlier, later }: IMomentOrder = orderMoments(staging);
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

/** For each moment those that are not before it and those that are not behind it, each at least through others. */
interface IMomentOrder {
  readonly earlier: readonly (readonly number[])[];
  readonly later: readonly (readonly number[])[];
}

/** Join the moments whose order the declaration tells. Those with a stated second stand in one row, neighbour by neighbour. */
function orderMoments(
  { moments, durations }: IAutoMovieResolvedStaging,
): IMomentOrder {
  const [earlier, later]: readonly number[][][] = [
    moments.map(() => []),
    moments.map(() => []),
  ];
  const order = (first: number, second: number): void => {
    earlier![first]!.push(second);
    later![second]!.push(first);
  };
  const stated: (readonly [moment: number, second: number])[] = [];
  // Moment 0 begins the staging and moment 1 ends it.
  moments.forEach(({ second }, moment): void => {
    order(0, moment);
    order(moment, 1);
    if (second !== null) stated.push([moment, second]);
  });
  stated.sort(([, one], [, other]) => one - other);
  stated.forEach(([moment, second], index): void => {
    const next: readonly [number, number] | undefined = stated[index + 1];
    if (next === undefined) return;
    order(moment, next[0]);
    if (next[1] === second) order(next[0], moment);
  });
  for (const { from, to, least, most } of durations) {
    if (least >= 0) order(from, to);
    if (most <= 0) order(to, from);
  }
  // A share is a position between two times, not a declaration of
  // their order. A nested share can establish the order of another.
  let pending = moments.flatMap(({ between }, moment) =>
    between ? [{ ...between, moment }] : [],
  );
  while (pending.length) {
    const before = pending.length;
    pending = pending.filter(({ moment, from, to, share }) => {
      if (share === 0 || share === 1) {
        const same = share === 0 ? from : to;
        order(same, moment);
        order(moment, same);
      } else if (reach(earlier!, from).has(to)) {
        order(from, moment);
        order(moment, to);
      } else if (reach(earlier!, to).has(from)) {
        order(to, moment);
        order(moment, from);
      } else return true;
      return false;
    });
    if (pending.length === before) break;
  }
  return { earlier: earlier!, later: later! };
}

/** All moments that a chain of neighbours leads to, the first one included. */
function reach(
  neighbours: readonly (readonly number[])[],
  first: number,
): ReadonlySet<number> {
  const found: Set<number> = new Set([first]);
  // A set that grows while it is walked shows each new entry once.
  for (const moment of found)
    for (const next of neighbours[moment]!) found.add(next);
  return found;
}
