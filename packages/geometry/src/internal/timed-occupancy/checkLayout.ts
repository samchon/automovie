import type {
  IAutoMovieConstraintError,
  IAutoMovieConstraintViolation,
  IAutoMovieLayoutCheck,
  IAutoMovieResult,
} from "@automovie/interface";

import { violation } from "../validation-diagnostics/violation";
import { appendNested } from "../validation-shared/appendNested";
import { foldConstraintFindings } from "../validation-shared/foldConstraintFindings";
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
 * An item that cannot be joined is left out with its findings, and so is an
 * allowance that names an unknown item, names one item twice or ends before it
 * starts. The others are checked.
 *
 * @reference [Scalable-CCD](https://github.com/Continuous-Collision-Detection/Scalable-CCD)
 *   sort-and-sweep via {@link joinTimedOccupancy}, followed by sorted closed
 *   interval set difference.
 */
export function checkLayout(
  request: IAutoMovieLayoutCheck.IRequest,
): IAutoMovieResult<
  IAutoMovieLayoutCheck.IResult,
  IAutoMovieConstraintError
> {
  const joined: ReturnType<typeof joinTimedOccupancy> = joinTimedOccupancy(
    request.items,
  );
  const violations: IAutoMovieConstraintViolation[] = [];
  appendNested({ items: violations }, joined, (path: string): string =>
    path.replace("$input", (): string => "$input.items"),
  );
  // Of two items with one id the first is the one that was joined.
  const items: Map<string, IAutoMovieLayoutCheck.IItem> = new Map();
  for (const item of request.items)
    if (!items.has(item.id)) items.set(item.id, item);
  const allowed: Map<string, [number, number][]> = new Map();
  request.allowances.forEach((
    allowance: IAutoMovieLayoutCheck.IAllowance,
    i: number,
  ): void => {
    const before: number = violations.length;
    const path: string = `$input.allowances[${i}]`;
    for (const side of ["a", "b"] as const)
      if (!items.has(allowance[side]))
        violations.push(
          violation("type", `${path}.${side}`, `An allowance must name an item of the layout, not the unknown "${allowance[side]}"; it is left out`, allowance[side]),
        );
    if (allowance.a === allowance.b)
      violations.push(
        violation("type", `${path}.b`, `An allowance must name two items, not "${allowance.a}" twice; it is left out`, allowance.b),
      );
    if (allowance.start <= allowance.end) {
      if (violations.length !== before) return;
      const key: string = pairKey(allowance.a, allowance.b);
      const list: [number, number][] | undefined = allowed.get(key);
      if (list) list.push([allowance.start, allowance.end]);
      else allowed.set(key, [[allowance.start, allowance.end]]);
    } else
      violations.push(
        violation("range", `${path}.end`, `An allowance must end at ${allowance.start} s or later, not at ${allowance.end} s; it is left out`, allowance.end),
      );
  });

  const blocks: IAutoMovieLayoutCheck.IBlock[] = [];
  let frozen: number = 0;
  let covered: number = 0;
  for (const pair of joined.value.pairs) {
    const a: IAutoMovieLayoutCheck.IItem = items.get(pair.a)!;
    const b: IAutoMovieLayoutCheck.IItem = items.get(pair.b)!;
    if (a.frozen && b.frozen) {
      ++frozen;
      continue;
    }
    const cover: [number, number][] | undefined =
      allowed.size === 0 ? undefined : allowed.get(pairKey(pair.a, pair.b));
    if (cover === undefined) {
      block(pair.start, pair.end);
      continue;
    }
    if (cover.length > 1)
      cover.sort((x, y): number => x[0] - y[0] || x[1] - y[1]);
    const before: number = blocks.length;
    uncovered(pair.start, pair.end, cover, block);
    if (blocks.length === before) ++covered;

    function block(start: number, end: number): void {
      blocks.push({
        a: pair.a,
        b: pair.b,
        start,
        end,
        reason: `${a.role} ${a.id} and ${b.role} ${b.id} occupy the same place from ${start} s to ${end} s`,
      });
    }
  }
  const value: IAutoMovieLayoutCheck.IResult = {
    pass: blocks.length === 0,
    blocks,
    counts: { ...joined.value.counts, frozen, allowed: covered },
  };
  const { errors } = foldConstraintFindings(violations);
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** The unordered key of two ids. */
function pairKey(a: string, b: string): string {
  return a < b ? `${a.length}:${a}${b}` : `${b.length}:${b}${a}`;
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
  block: (from: number, to: number) => void,
): void {
  if (start === end) {
    if (!cover.some(([s, e]): boolean => s <= start && start <= e)) block(start, end);
    return;
  }
  let cursor: number = start;
  for (const [s, e] of cover) {
    if (e < cursor) continue;
    if (s >= end) break;
    if (s > cursor) block(cursor, s);
    cursor = Math.max(cursor, e);
    if (cursor >= end) break;
  }
  if (cursor < end) block(cursor, end);
}
