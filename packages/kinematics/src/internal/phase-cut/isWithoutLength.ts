import type { IGroupSpan } from "./IGroupSpan";
import type { IMomentGroups } from "./IMomentGroups";

/**
 * Whether something that lasts ends with its begin or before it, so no phase can hold it.
 *
 * In a staging whose end is its begin nothing has a length, and none is without one.
 */
export function isWithoutLength(
  { names }: IMomentGroups,
  { from, to, single }: IGroupSpan,
): boolean {
  return names.length > 1 && !single && to <= from;
}
