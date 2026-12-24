import { BEFORE_BEGIN } from "./BEFORE_BEGIN";
import type { IMomentGroups } from "./IMomentGroups";

/**
 * Join moments that are nearer than one cut.
 *
 * In order of time a group is measured from its first member, so a chain of near moments
 * does not grow without end. Its second is that of the first member, and the last group has
 * the second of the end. The order of the moments' numbers changes nothing.
 *
 * @reference IHMC open-robotics-software 4d2cfccb, BipedContactSequenceTools.java, `collapseTransitionEvents`: transitions within an epsilon become one, and one phase lies between two neighbours. The method alone, no code. Departure: measured from the first member of a group.
 *
 * @param seconds The second of each moment. Not a number for one that never comes. One that lies outside of the staging is in no group.
 * @param nearest Seconds from which on two moments are two cuts.
 */
export function groupMoments(
  seconds: Float64Array,
  nearest: number,
): IMomentGroups {
  const [begin, end]: Float64Array = seconds;
  const isBefore = (second: number): boolean => begin - second >= nearest;
  const of: Int32Array = Int32Array.from(
    seconds,
    (second: number): number => (isBefore(second) ? BEFORE_BEGIN : -1),
  );
  const names: number[] = [];
  const groups: number[] = [];
  // What rounding puts just outside the staging belongs to its nearer end.
  const placed: Float64Array = seconds.map((second: number): number =>
    Math.min(end, Math.max(begin, second)),
  );
  const order: Int32Array = Int32Array.from(seconds.keys())
    .filter((moment: number): boolean => seconds[moment] - end < nearest && !isBefore(seconds[moment]))
    .sort((a: number, b: number): number => placed[a] - placed[b] || a - b);
  for (const moment of order) {
    const last: number = groups.length - 1;
    if (last < 0 || placed[moment] - groups[last] >= nearest) {
      of[moment] = groups.length;
      names.push(moment);
      groups.push(placed[moment]);
      continue;
    }
    of[moment] = last;
    names[last] = Math.min(names[last], moment);
  }
  if (groups.length > 1) groups[groups.length - 1] = end;
  return { of, names, seconds: groups };
}
