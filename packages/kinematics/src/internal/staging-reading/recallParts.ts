import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingPart } from "./IReadingPart";
import { findMoment } from "./findMoment";
import { partsOfStatement } from "./partsOfStatement";

/**
 * Give the occurrences of a staging that was read the parts into which exclusions cut its relations.
 *
 * The bounds decided how many parts there are, so they are taken from what was read and not found
 * again. The moments of the staging are known already.
 */
export function recallParts(
  reading: IReading,
  { statements, durations }: Pick<IAutoMovieResolvedStaging, "statements" | "durations">,
): void {
  const { entries, numbered } = reading;
  if (entries.every(({ node }): boolean => node.type !== "relation" || node.except === undefined)) return;
  const listed: readonly IReadingEntry[] = [...entries];
  const quiet: IReading = { ...reading, report: AutoMovieGeometryRigReadingOperations.openReport() };
  entries.length = 0;
  numbered.length = 0;
  for (const entry of listed) {
    entries.push(entry);
    const { node, segments } = entry;
    if (entry.number < 0) continue;
    const parts: readonly number[] = partsOfStatement(statements, numbered.length);
    entry.number = parts[0]!;
    numbered.push(entry);
    if (node.type !== "relation" || node.except === undefined) continue;
    const { from } = statements[parts[0]!]!;
    const named: number = findMoment(quiet, entry, node.during.from, [...segments, "during", "from"]);
    const isBegun: boolean = named === from || durations.some((one): boolean =>
      one.from === named && one.to === from && one.least === 0 && one.most === 0);
    const own: IReadingEntry[] = [entry];
    const partOf = (index: number): IReadingPart => ({
      whole: { entries: own },
      from: index === 0 && isBegun ? null : index,
      to: index === parts.length - 1 ? null : index,
      ordered: false,
      empty: false,
    });
    entry.part = partOf(0);
    parts.slice(1).forEach((number: number, index: number): void => {
      const part: IReadingEntry = {
        ...entry,
        address: statements[number]!.address,
        number,
        inside: [],
        part: partOf(index + 1),
      };
      own.push(part);
      entries.push(part);
      numbered.push(part);
    });
  }
  reading.members = undefined;
}
