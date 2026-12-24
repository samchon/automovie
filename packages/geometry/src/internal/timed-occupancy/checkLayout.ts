import type {
  IAutoMovieLayoutCheck,
  IAutoMovieTimedOccupancy,
} from "@automovie/interface";

import { joinTimedOccupancy } from "./joinTimedOccupancy";

/**
 * Report where a layout's volumes block each other while both are used.
 *
 * Joins the items with `joinTimedOccupancy`, so pairs that never coexist are
 * never compared. A pair of two frozen items is counted, not reported. From
 * each other pair's shared interval the allowances of that pair are taken
 * away; what remains is a block. An interval left only at an allowance's
 * bound is not a block.
 *
 * @throws {Error} As `joinTimedOccupancy` does, or when an allowance names an
 *   unknown item, names one item twice, or has an interval that is not finite
 *   and ordered.
 */
export function checkLayout(
  request: IAutoMovieLayoutCheck.IRequest,
): IAutoMovieLayoutCheck.IResult {
  const joined: IAutoMovieTimedOccupancy.IResult = joinTimedOccupancy(
    request.items,
  );
  const items: Map<string, IAutoMovieLayoutCheck.IItem> = new Map(
    request.items.map(
      (
        item: IAutoMovieLayoutCheck.IItem,
      ): [string, IAutoMovieLayoutCheck.IItem] => [
        item.id,
        item,
      ],
    ),
  );
  const allowed: Map<string, [number, number][]> = new Map();
  request.allowances.forEach((
    allowance: IAutoMovieLayoutCheck.IAllowance,
    i: number,
  ): void => {
    for (const id of [allowance.a, allowance.b])
      if (!items.has(id))
        throw new Error(`Allowance ${i} names the unknown item "${id}".`);
    if (allowance.a === allowance.b)
      throw new Error(`Allowance ${i} names "${allowance.a}" twice.`);
    if (allowance.start > allowance.end)
      throw new Error(`Allowance ${i} has the interval [${allowance.start}, ${allowance.end}], not ordered.`);
    const key: string = pairKey(allowance.a, allowance.b);
    const list: [number, number][] = allowed.get(key) ?? [];
    list.push([allowance.start, allowance.end]);
    allowed.set(key, list);
  });

  const blocks: IAutoMovieLayoutCheck.IBlock[] = [];
  let frozen: number = 0;
  let covered: number = 0;
  for (const pair of joined.pairs) {
    const a: IAutoMovieLayoutCheck.IItem = items.get(pair.a)!;
    const b: IAutoMovieLayoutCheck.IItem = items.get(pair.b)!;
    if (a.frozen && b.frozen) {
      ++frozen;
      continue;
    }
    const spans: [number, number][] = uncovered(
      pair.start,
      pair.end,
      (allowed.get(pairKey(pair.a, pair.b)) ?? []).slice().sort(
        (x, y): number => x[0] - y[0] || x[1] - y[1],
      ),
    );
    if (spans.length === 0) ++covered;
    for (const [start, end] of spans)
      blocks.push({
        a: pair.a,
        b: pair.b,
        start,
        end,
        reason: `${a.role} ${a.id} and ${b.role} ${b.id} occupy the same place from ${start} s to ${end} s`,
      });
  }
  return {
    pass: blocks.length === 0,
    blocks,
    counts: { ...joined.counts, frozen, allowed: covered },
  };
}

/** The unordered key of two ids. */
function pairKey(a: string, b: string): string {
  return a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`;
}

/**
 * The parts of `[start, end]` outside the sorted closed `cover` intervals. A
 * part only as long as a point is kept only when the whole interval is that
 * point and no cover holds it.
 */
function uncovered(
  start: number,
  end: number,
  cover: readonly [number, number][],
): [number, number][] {
  if (start === end)
    return cover.some(([s, e]): boolean => s <= start && start <= e) ? [] : [[start, end]];
  const spans: [number, number][] = [];
  let cursor: number = start;
  for (const [s, e] of cover) {
    if (e < cursor) continue;
    if (s >= end) break;
    if (s > cursor) spans.push([cursor, s]);
    cursor = Math.max(cursor, e);
    if (cursor >= end) break;
  }
  if (cursor < end) spans.push([cursor, end]);
  return spans;
}
