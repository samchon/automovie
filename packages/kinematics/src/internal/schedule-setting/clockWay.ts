import type { IAutoMovieResolvedStaging } from "@automovie/interface";

const WAY_STATEMENTS: WeakMap<IAutoMovieResolvedStaging, Int32Array> = new WeakMap();
const MOMENT_ORDERS: WeakMap<IAutoMovieResolvedStaging, clockWay.IMomentOrder> = new WeakMap();

function wayStatementsOf(staging: IAutoMovieResolvedStaging): Int32Array {
  let cached: Int32Array | undefined = WAY_STATEMENTS.get(staging);
  if (cached === undefined) {
    const list: number[] = [];
    for (let number: number = 0; number < staging.statements.length; ++number) {
      const { type } = staging.statements[number]!.statement;
      if (type === "relation" || type === "goal" || type === "path") list.push(number);
    }
    cached = Int32Array.from(list);
    WAY_STATEMENTS.set(staging, cached);
  }
  return cached;
}

/**
 * Tell what holds along a way before any moment has a second.
 *
 * The declared bounds order many moments alone. A statement counts when they prove that it
 * begins no later than the way and ends no earlier.
 */
export function clockWay(
  staging: IAutoMovieResolvedStaging,
  statement: number,
  prepared?: clockWay.IMomentOrder,
): IWayClock {
  const { from, to } = staging.statements[statement]!;
  let order: clockWay.IMomentOrder | undefined = prepared;
  if (order === undefined) {
    order = MOMENT_ORDERS.get(staging);
    if (order === undefined) {
      order = orderMoments(staging);
      MOMENT_ORDERS.set(staging, order);
    }
  }
  const { earlier, later }: clockWay.IMomentOrder = order;
  const count: number = staging.moments.length;
  const untilFrom: Uint8Array = reachMask(later, count, from);
  const untilTo: Uint8Array = reachMask(later, count, to);
  const sinceFrom: Uint8Array = reachMask(earlier, count, from);
  const sinceTo: Uint8Array = reachMask(earlier, count, to);
  const seconds: Float64Array = new Float64Array(count);
  for (let moment: number = 0; moment < count; ++moment) {
    if (untilFrom[moment] === 1) seconds[moment] = sinceFrom[moment] === 1 ? 0 : -1;
    else seconds[moment] = untilTo[moment] === 1 && sinceTo[moment] === 1 ? 1 : 2;
  }
  const candidates: Int32Array = wayStatementsOf(staging);
  const active: number[] = [];
  for (let i: number = 0; i < candidates.length; ++i) {
    const number: number = candidates[i]!;
    const one = staging.statements[number]!;
    if (untilFrom[one.from] === 1 && sinceTo[one.to] === 1) active.push(number);
  }
  return {
    seconds,
    active: Int32Array.from(active),
  };
}

export namespace clockWay {
  /** For each moment those that are not before it and those that are not behind it, each at least through others. */
  export interface IMomentOrder {
    readonly earlier: readonly (readonly number[])[];
    readonly later: readonly (readonly number[])[];
  }

  /** Prepare the declaration-only moment order once for reuse across ways of the same staging. */
  export function prepare(staging: IAutoMovieResolvedStaging): IMomentOrder {
    return orderMoments(staging);
  }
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

/** Join the moments whose order the declaration tells. Those with a stated second stand in one row, neighbour by neighbour. */
function orderMoments(
  { moments, durations }: IAutoMovieResolvedStaging,
): clockWay.IMomentOrder {
  const count: number = moments.length;
  const earlier: number[][] = Array.from({ length: count }, (): number[] => []);
  const later: number[][] = Array.from({ length: count }, (): number[] => []);
  const order = (first: number, second: number): void => {
    earlier[first]!.push(second);
    later[second]!.push(first);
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
  const marks: Int32Array = new Int32Array(count);
  const queue: number[] = [];
  let stamp: number = 0;
  const canReach = (start: number, target: number): boolean => {
    if (start === target || start === 0 || target === 1) return true;
    ++stamp;
    marks[start] = stamp;
    queue.length = 0;
    queue.push(start);
    for (let head: number = 0; head < queue.length; ++head) {
      for (const next of earlier[queue[head]!]!) {
        if (next === target) return true;
        if (marks[next] === stamp) continue;
        marks[next] = stamp;
        queue.push(next);
      }
    }
    return false;
  };
  while (pending.length) {
    const before = pending.length;
    pending = pending.filter(({ moment, from, to, share }) => {
      if (share === 0 || share === 1) {
        const same = share === 0 ? from : to;
        order(same, moment);
        order(moment, same);
      } else if (canReach(from, to)) {
        order(from, moment);
        order(moment, to);
      } else if (canReach(to, from)) {
        order(to, moment);
        order(moment, from);
      } else return true;
      return false;
    });
    if (pending.length === before) break;
  }
  return { earlier, later };
}

/** Mask of all moments that a chain of neighbours leads to, the first one included. */
function reachMask(
  neighbours: readonly (readonly number[])[],
  count: number,
  first: number,
): Uint8Array {
  const seen: Uint8Array = new Uint8Array(count);
  seen[first] = 1;
  const queue: number[] = [first];
  for (let head: number = 0; head < queue.length; ++head) {
    for (const next of neighbours[queue[head]!]!) {
      if (seen[next] === 1) continue;
      seen[next] = 1;
      queue.push(next);
    }
  }
  return seen;
}
