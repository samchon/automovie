import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { findEntry } from "./findEntry";

/** The numbers of all occurrences that an id of a statement, a group or a cycle means, with all parts of a cut relation. */
export function findStatements(
  reading: IReading,
  { scope }: Pick<IReadingEntry, "scope">,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  id: string,
): readonly number[] {
  const found: IReadingEntry | undefined = findEntry(
    reading,
    segments,
    scope,
    id,
  )?.entry;
  if (found === undefined) return [];
  if (found.number >= 0)
    return (found.part?.whole.entries ?? [found]).map(({ number }): number => number);
  if (reading.members?.size !== reading.numbered.length) {
    const groups = new Map<IReadingEntry, IReadingEntry[]>();
    for (const one of reading.entries) {
      const { holder } = one.scope;
      if (!holder) continue;
      const children = groups.get(holder);
      if (children) children.push(one);
      else groups.set(holder, [one]);
    }
    reading.members = { size: reading.numbered.length, groups };
  }
  // Retain only direct edges. A trial can append children of an earlier choice.
  const result: number[] = [];
  let ordered = true;
  const visit = (group: IReadingEntry): void => {
    for (const one of reading.members!.groups.get(group) ?? []) {
      if (one.number < 0) visit(one);
      else {
        if (one.number < (result.at(-1) ?? -1)) ordered = false;
        result.push(one.number);
      }
    }
  };
  visit(found);
  return ordered ? result : result.sort((a, b) => a - b);
}
