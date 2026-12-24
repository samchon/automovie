import type { IGroupSpan } from "./IGroupSpan";
import type { IMomentGroups } from "./IMomentGroups";

/**
 * The groups between which something holds, or `null` when it never begins.
 *
 * What has no moments holds all the time, and what never ends holds to the end of the
 * staging. A begin at the end itself with an end that never comes holds nowhere.
 */
export function groupSpan(
  { of, names }: IMomentGroups,
  { from, to }: { readonly from: number; readonly to: number },
): IGroupSpan | null {
  const last: number = names.length - 1;
  if (from < 0) return { from: 0, to: last, single: false };
  const begin: number = of[from];
  if (begin < 0) return null;
  if (from === to) return { from: begin, to: begin, single: true };
  const end: number = of[to];
  if (end < 0) return begin === last && last > 0 ? null : { from: begin, to: last, single: false };
  return { from: begin, to: end, single: false };
}
