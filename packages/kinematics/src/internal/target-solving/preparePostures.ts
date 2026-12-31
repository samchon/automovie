import type { IAutoMovieResolvedPart, IAutoMovieResolvedStaging } from "@automovie/interface";

import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { solvedPrefix } from "../span-correcting/solvedPrefix";
import type { IPosedTarget } from "./IPosedTarget";

/**
 * Index the poses of one pass. Only earlier ranks fence in a coordinate.
 * A continuing hold also sees solved parts of earlier steps and of this pass.
 * At coincident seconds the first solve of a coordinate keeps precedence.
 */
export function preparePostures(
  staging: IAutoMovieResolvedStaging,
  posed: readonly IPosedTarget[],
  earlier: readonly ISolvedKnot[],
  solved: readonly ISolvedKnot[],
  answered: readonly IPosedTarget[] = posed,
) {
  const bounds = new Map<number, Map<number, { first: number; last: number; key: number }>>();
  for (const { second, statements, laid } of posed) {
    const keyed = statements.some((index) => staging.statements[index]!.statement.type === "keys");
    for (const { body, coordinates } of laid) {
      const own = entry(bounds, body, () => new Map());
      for (const coordinate of coordinates) {
        const span = entry(own, coordinate, () => ({ first: second, last: second, key: Infinity }));
        span.first = Math.min(span.first, second);
        span.last = Math.max(span.last, second);
        if (keyed) span.key = Math.min(span.key, second);
      }
    }
  }

  const joints = new Map<number, Map<number, IVisit[]>>();
  const statements = new Map<number, IVisit[]>();
  const held = new Map<number, Map<number, Map<number, IVisit[]>>>();
  const byJoint = new Map<number, Map<number, IAnswers>>();
  const prefix = answered.length;
  let indexed: number = 0;
  const step: Pick<IVisit, "knot">[] = [];
  const { solvedAt } = solvedPrefix(solved);
  let next = 0;
  let order = 0;
  for (const knot of earlier) add(knot);

  /** Merge earlier ranks and this pass only as far as the caller looks back. */
  function* answers(body: number, coordinate: number, before: number): Iterable<IPosedTarget> {
    while (indexed < answered.length) {
      const rank = indexed < prefix ? "prior" : "current";
      const target: IPosedTarget = answered[indexed++]!;
      for (const part of target.knot.asked)
        for (const one of part.unknowns) {
          const own = entry(byJoint, one.body, () => new Map());
          for (const index of one.coordinates) {
            const list = entry<IAnswers>(own, index, () => ({ prior: [], current: [] }))[rank];
            if (!list.length || list[list.length - 1]!.second <= target.second)
              list.push(target);
            else {
              let low: number = 0;
              let high: number = list.length;
              while (low < high) {
                const middle: number = low + Math.floor((high - low) / 2);
                if (list[middle]!.second <= target.second) low = middle + 1;
                else high = middle;
              }
              list.splice(low, 0, target);
            }
          }
        }
    }
    const lists = byJoint.get(body)?.get(coordinate);
    if (!lists) return;
    const { prior, current } = lists;
    let left = earlierThan(prior, before);
    let right = earlierThan(current, before);
    // The later solve wins a tie. Every previous rank precedes this pass.
    while (left || right) {
      if (right && (!left || current[right - 1]!.second >= prior[left - 1]!.second))
        yield current[--right]!;
      else yield prior[--left]!;
    }
  }

  function add(knot: ISolvedKnot): void {
    for (const part of knot.asked) {
      const visit = { knot, part, order: order++ };
      for (const index of part.statements) insert(entry(statements, index, () => []), visit);
      for (const { body, coordinates } of part.unknowns) {
        const own = entry(joints, body, () => new Map());
        const tracked = held.get(body);
        for (const coordinate of coordinates) {
          insert(entry(own, coordinate, () => []), visit);
          const holds = tracked?.get(coordinate);
          if (!holds) continue;
          for (const index of part.statements) {
            const shared = holds.get(index);
            if (shared) insert(shared, visit);
          }
        }
      }
    }
  }

  return (second: number) => {
    while (next < solved.length) {
      const knot = solved[next++]!;
      add(knot);
      insert(step, { knot });
    }
    const latest = (body: number, coordinate: number, statement?: number) => {
      const visits = joints.get(body)?.get(coordinate);
      if (!visits) return undefined;
      if (statement === undefined) return visits[boundary(visits, second) - 1];
      const matches = statements.get(statement);
      if (!matches) return undefined;
      // Index only a requested joint/hold pair. Additions to the pass
      // extend it in add(), even when no preceding visit matched.
      const own = entry(held, body, () => new Map());
      const holds = entry(own, coordinate, () => new Map());
      const shared = entry(holds, statement, () => matches.length < visits.length
        ? matches.filter(({ part }) => part.unknowns.some((one) =>
            one.body === body && one.coordinates.includes(coordinate)))
        : visits.filter(({ part }) => part.statements.includes(statement)));
      return shared[boundary(shared, second) - 1];
    };
    return {
      solvedAt,
      answers,
      before: (at: number) => step[boundary(step, at) - 1]?.knot,
      latest,
      previous(open: readonly IAutoMovieResolvedPart.IUnknown[]): ISolvedKnot[] {
        const found = new Map<ISolvedKnot, number>();
        for (const { body, coordinates } of open)
          for (const coordinate of coordinates) {
            const visit = latest(body, coordinate);
            if (visit) found.set(visit.knot, visit.order);
          }
        return [...found.keys()].sort((a, b) => found.get(a)! - found.get(b)!);
      },
      metSince(index: number, at: number): boolean {
        const visits = statements.get(index);
        return visits !== undefined && (visits[boundary(visits, second) - 1]?.knot.second ?? -Infinity) > at;
      },
      free(body: number, coordinate: number): boolean {
        const span = bounds.get(body)?.get(coordinate);
        return !span || (span.key >= second && (span.first >= second || span.last <= second));
      },
    };
  };
}

interface IAnswers {
  readonly prior: IPosedTarget[];
  readonly current: IPosedTarget[];
}

function earlierThan(list: readonly IPosedTarget[], second: number): number {
  let low = 0;
  let high = list.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (list[middle]!.second < second) low = middle + 1;
    else high = middle;
  }
  return low;
}

interface IVisit {
  readonly order: number;
  readonly knot: ISolvedKnot;
  readonly part: IAutoMovieResolvedPart;
}

function entry<T>(map: Map<number, T>, key: number, create: () => T): T {
  let value = map.get(key);
  if (value === undefined) {
    value = create();
    map.set(key, value);
  }
  return value;
}

/** Later entries at the same second go first, so a reverse lookup finds the first solve. */
function insert<T extends Pick<IVisit, "knot">>(visits: T[], visit: T): void {
  if (!visits.length || visits[visits.length - 1]!.knot.second < visit.knot.second)
    visits.push(visit);
  else visits.splice(boundary(visits, visit.knot.second), 0, visit);
}

function boundary(visits: readonly Pick<IVisit, "knot">[], second: number): number {
  let low = 0;
  let high = visits.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (visits[middle]!.knot.second < second) low = middle + 1;
    else high = middle;
  }
  return low;
}
