import type { IGroupSpan } from "./IGroupSpan";
import type { IMomentGroups } from "./IMomentGroups";
import { groupSpan } from "./groupSpan";
import { isWithoutLength } from "./isWithoutLength";

/** The groups between which something holds, or `null` when it never does or has no length. */
export function holdingSpan(
  groups: IMomentGroups,
  interval: Parameters<typeof groupSpan>[1],
): IGroupSpan | null {
  const span: IGroupSpan | null = groupSpan(groups, interval);
  return span === null || isWithoutLength(groups, span) ? null : span;
}
