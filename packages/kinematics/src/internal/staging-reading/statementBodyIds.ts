import type {
  IAutoMovieBodySet,
  IAutoMovieCoordinateReference,
  IAutoMovieFrameReference,
} from "@automovie/interface";

import type { IReadingEntry } from "./IReadingEntry";
import { frameBodyIds } from "./frameBodyIds";
import { mapStatement } from "./mapStatement";

/** The ids of all bodies that take part in a declared statement, or in any that it holds. */
export function statementBodyIds(
  entry: IReadingEntry,
): ReadonlySet<string> {
  const ids: Set<string> = new Set<string>();
  collectBodyIds(entry, ids);
  return ids;
}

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

function collectBodyIds(
  entry: IReadingEntry,
  ids: Set<string>,
  soleParticipant: boolean = false,
): void {
  const { node, inside } = entry;
  // A manner supplies parameters. It cannot make its own body participate.
  if (soleParticipant && node.type === "manner") return;
  for (let i: number = 0; i < inside.length; ++i)
    for (const held of inside[i]!.entries.values()) {
      collectBodyIds(held, ids, soleParticipant);
      if (soleParticipant && ids.size > 1) return;
    }
  if (node.type === "group" || node.type === "cycle" || node.type === "choice")
    return;
  mapStatement.walk(node, null, ({ field: { type }, value }): void => {
    if (type === "body") ids.add(value as string);
    else if (type === "coordinate" || type === "part")
      ids.add((value as IAutoMovieCoordinateReference).body);
    else if (type === "set") {
      const bodies: readonly string[] = (value as IAutoMovieBodySet).bodies;
      for (let i: number = 0; i < bodies.length; ++i) ids.add(bodies[i]!);
    } else if (type === "frame") {
      const found: readonly string[] = frameBodyIds(value as IAutoMovieFrameReference);
      for (let i: number = 0; i < found.length; ++i) ids.add(found[i]!);
    }
  });
}
