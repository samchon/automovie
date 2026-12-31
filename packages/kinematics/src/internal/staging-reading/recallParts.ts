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
    const [begin, end] = (["from", "to"] as const).map((side): number => {
      const stated = node.during[side];
      return stated === null ? 1 : findMoment(quiet, entry, stated, [...segments, "during", side]);
    }) as [number, number];
    // Some exclusions count with their neighbour or not at all, so the place of
    // a part does not tell which of them bound it. Its moments do.
    const edges: readonly (readonly number[])[] = (entry.exclusions ?? []).map(({ origin, value }) =>
      (["from", "to"] as const).map((side): number => {
        const stated = value[side];
        return stated === null ? 1 : findMoment(quiet, entry, stated, [...segments, "except", origin, side]);
      }),
    );
    const isSame = (first: number, second: number): boolean => first === second || durations.some((one): boolean =>
      ((one.from === first && one.to === second) || (one.from === second && one.to === first)) &&
      one.least === 0 && one.most === 0);
    const own: IReadingEntry[] = [entry];
    const partOf = (index: number): IReadingPart => {
      const { from, to } = statements[parts[index]!]!;
      let after: number | null = null;
      let before: number | null = null;
      if (!isSame(begin, from))
        edges.forEach(([, over], place): void => {
          if (isSame(over!, from)) after = place;
        });
      if (!isSame(end, to)) {
        const place: number = edges.findIndex(([first]) => isSame(first!, to));
        if (place >= 0) before = place;
      }
      // Only the part that holds the end of a covered relation has neither.
      return { whole: { entries: own }, from: after, to: before, ordered: false, empty: index > 0 && after === null && before === null };
    };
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
