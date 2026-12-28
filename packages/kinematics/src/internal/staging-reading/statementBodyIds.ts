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

function collectBodyIds(entry: IReadingEntry, ids: Set<string>): void {
  const { node, inside } = entry;
  for (let i: number = 0; i < inside.length; ++i)
    for (const held of inside[i]!.entries.values())
      collectBodyIds(held, ids);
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
