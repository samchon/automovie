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
  const step: Pick<IVisit, "knot">[] = [];
  const { solvedAt } = solvedPrefix(solved);
  let next = 0;
  let order = 0;
  for (const knot of earlier) add(knot);

  function add(knot: ISolvedKnot): void {
    for (const part of knot.asked) {
      const visit = { knot, part, order: order++ };
      for (const index of part.statements) insert(entry(statements, index, () => []), visit);
      for (const { body, coordinates } of part.unknowns) {
        const own = entry(joints, body, () => new Map());
        for (const coordinate of coordinates) insert(entry(own, coordinate, () => []), visit);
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
      for (let i = boundary(visits, second) - 1; i >= 0; --i) {
        const visit = visits[i]!;
        if (statement === undefined || visit.part.statements.includes(statement)) return visit;
      }
      return undefined;
    };
    return {
      solvedAt,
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
