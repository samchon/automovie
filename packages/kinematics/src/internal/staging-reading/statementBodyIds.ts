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
  { node, inside }: IReadingEntry,
): ReadonlySet<string> {
  const ids: Set<string> = new Set<string>();
  for (const { entries } of inside)
    for (const held of entries.values())
      for (
      const id of
      statementBodyIds(held)
    )
      ids.add(id);
  if (node.type === "group" || node.type === "cycle" || node.type === "choice")
    return ids;
  mapStatement(node, [], ({ field: { type }, value }): unknown => {
    if (type === "body") ids.add(value as string);
    if (type === "coordinate" || type === "part")
      ids.add((value as IAutoMovieCoordinateReference).body);
    if (type === "set")
      for (const id of (value as IAutoMovieBodySet).bodies) ids.add(id);
    if (type === "frame")
      for (
      const id of
      frameBodyIds(value as IAutoMovieFrameReference)
    )
      ids.add(id);
    return value;
  });
  return ids;
}
