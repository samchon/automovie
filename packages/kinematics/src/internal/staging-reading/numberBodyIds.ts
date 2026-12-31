import type { IReadingEntry } from "./IReadingEntry";
import { collectBodyIds } from "./collectBodyIds";
import { statementBodyIds } from "./statementBodyIds";

/**
 * A planned instant may carry a group's numbers without naming the body itself.
 * Keep the instant's own address and time for explicit manners and occurrence draws.
 * Lifetime bounds and shifts still belong to the statements that name the body.
 */
export function numberBodyIds(entry: IReadingEntry): ReadonlySet<string> {
  const own: ReadonlySet<string> = statementBodyIds(entry);
  const { scope, node } = entry;
  if (own.size !== 0 || node.type !== "instant" || scope.holder?.node.type !== "group")
    return own;
  if (scope.numberBodies === undefined) {
    const ids: Set<string> = new Set();
    collectBodyIds(scope.holder, ids, true);
    scope.numberBodies = ids.size === 1 ? ids : own;
  }
  return scope.numberBodies;
}
