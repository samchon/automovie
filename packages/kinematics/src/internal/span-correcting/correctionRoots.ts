import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import { placedByDeclarations } from "../least-work/placedByDeclarations";
import type { ITimed } from "../leg-solving/ITimed";
import { worldHeldRoots } from "../root-carrying/worldHeldRoots";

/**
 * Joining adjacent corrections gives their joints a common time. A freedom
 * opened on one side still belongs to its base or path on the other side.
 * The correction on a free side grows from zero at that boundary. Locks
 * follow the solved entry value and are applied by holdLocks and keepLocks.
 */
export function correctionRoots(
  timed: Pick<ITimed, "staging" | "schedule" | "holders" | "ways" | "roots">,
  unknowns: IAutoMovieResolvedSpan["unknowns"],
) {
  const { staging, schedule } = timed;
  type Sections = Map<number | null, IAutoMovieMotionInterval[]>;
  const held = new Map<number, Sections>();
  const worldHeld: Map<number, readonly IAutoMovieMotionInterval[]> = unknowns.some((one) => one.root)
    ? worldHeldRoots(timed as ITimed)
    : new Map();
  const allowed = new Map(unknowns.map((one) => [one.body, one]));
  const add = (body: number, axis: number | null, time: IAutoMovieMotionInterval): void => {
    const one = allowed.get(body);
    if (!one || !(axis === null ? one.root : one.coordinates.includes(axis))) return;
    let own = held.get(body);
    if (!own) held.set(body, own = new Map());
    const list = own.get(axis);
    if (list) list.push(time);
    else own.set(axis, [time]);
  };
  for (const { body, root } of unknowns)
    if (root && staging.bodies[body]!.fixed) add(body, null, { start: -Infinity, end: Infinity });
  placedByDeclarations({ staging, schedule }, add, new Set(allowed.keys()));
  for (const own of held.values())
    for (const list of own.values()) list.sort((a, b) => a.start - b.start);
  return {
    /** A held offset can continue only through a wholly free stretch. */
    open: (
      given: IAutoMovieResolvedSpan["unknowns"],
      second: number,
      from: number = second,
      target?: { readonly roots: readonly number[]; readonly interval: IAutoMovieMotionInterval },
    ): IAutoMovieResolvedSpan["unknowns"] => {
      if (held.size === 0) return given;
      const first = Math.min(from, second);
      const last = Math.max(from, second);
      let changed: (typeof given)[number][] | undefined;
      for (const [index, one] of given.entries()) {
        const own = held.get(one.body);
        if (!own) {
          changed?.push(one);
          continue;
        }
        // A target explicitly posed with its root can be solved again
        // under the same whole-span placement. It grants no correction
        // through that placement and cannot cross into a different base.
        const root = one.root && !own.get(null)?.some(({ start, end }) =>
          start <= last && first <= end && !(target && !staging.bodies[one.body]!.fixed &&
            start <= target.interval.start && end >= target.interval.end && target.roots.includes(one.body)));
        const blocked = (axis: number): boolean =>
          own.get(axis)?.some(({ start, end }) => start <= last && first <= end) ?? false;
        if (one.root === root && !one.coordinates.some(blocked)) {
          changed?.push(one);
          continue;
        }
        changed ??= given.slice(0, index);
        const coordinates = one.coordinates.filter((axis) => !blocked(axis));
        if (root || coordinates.length) changed.push({ ...one, root, coordinates });
      }
      return changed ?? given;
    },
    free: (
      body: number,
      within: IAutoMovieMotionInterval,
      axis: number | null = null,
    ): readonly IAutoMovieMotionInterval[] => {
      const list = held.get(body)?.get(axis) ?? [];
      const relations = axis === null ? worldHeld.get(body) ?? [] : [];
      if (list.length === 0 && relations.length === 0) return [within];
      const blocked = mergeIntervals(list, relations);
      const free: IAutoMovieMotionInterval[] = [];
      let start = within.start;
      for (const time of blocked) {
        if (time.start > within.end) break;
        if (time.end < start) continue;
        if (start < time.start) free.push({ start, end: time.start });
        start = time.end;
        if (start >= within.end) return free;
      }
      free.push({ start, end: within.end });
      return free;
    },
  };
}

/** Merge two interval lists that each stand in rising order. */
function mergeIntervals(
  first: readonly IAutoMovieMotionInterval[],
  second: readonly IAutoMovieMotionInterval[],
): readonly IAutoMovieMotionInterval[] {
  const merged: IAutoMovieMotionInterval[] = [];
  let [i, j] = [0, 0];
  while (i < first.length || j < second.length) {
    const a = first[i];
    const b = second[j];
    if (b === undefined || (a !== undefined && a.start <= b.start)) {
      merged.push(a!);
      ++i;
    } else {
      merged.push(b);
      ++j;
    }
  }
  return merged;
}
