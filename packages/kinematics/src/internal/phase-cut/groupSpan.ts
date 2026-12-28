import { BEFORE_BEGIN } from "./BEFORE_BEGIN";
import type { IGroupSpan } from "./IGroupSpan";
import type { IMomentGroups } from "./IMomentGroups";

/**
 * The groups between which something holds, or `null` when it never does.
 *
 * What has no moments holds all the time, and what never ends holds to the end of the
 * staging. A begin at the end itself with an end that never comes holds nowhere.
 *
 * What begins before the staging holds from its begin on, and what is over by then nowhere.
 *
 * The earliest cut that comes takes the place of the end when it lies before it. With a cut
 * that is no later than the begin the whole does not happen.
 */
const EMPTY_CUTS: Int32Array = new Int32Array(0);

export function groupSpan(
  { of, names }: IMomentGroups,
  { from, to, cuts = EMPTY_CUTS }: { readonly from: number; readonly to: number; readonly cuts?: Int32Array },
): IGroupSpan | null {
  const last: number = names.length - 1;
  if (from >= 0 && of[to] === BEFORE_BEGIN) return null;
  const begin: number = from < 0 || of[from] === BEFORE_BEGIN ? 0 : of[from];
  if (begin < 0) return null;
  let cut: number = Infinity;
  for (let i: number = 0; i < cuts.length; ++i) {
    const group: number = of[cuts[i]!]!;
    if (group !== -1 && group < cut) cut = group;
  }
  if (cut <= begin) return null;
  if (from >= 0 && from === to) return { from: begin, to: begin, single: true };
  const end: number = from < 0 || of[to] < 0 ? last : of[to];
  if (from >= 0 && of[to] < 0 && begin === last && last > 0) return null;
  return { from: begin, to: Math.min(end, cut), single: false };
}
