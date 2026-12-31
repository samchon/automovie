import type { IReading } from "./IReading";
import type { IReadingChoice } from "./IReadingChoice";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingTrial } from "./IReadingTrial";
import { isLateChoice } from "./isLateChoice";
import { readTrial } from "./readTrial";
import { readWhen } from "./readWhen";

/**
 * Read the groups of all choices that nothing has decided yet.
 *
 * The groups that a choice without a condition leaves are read as well, once for all passes,
 * so that their faults are told.
 *
 * The conditions of all choices come first. They may name new moments of the staging, and the
 * moments of a group go on from the last one of these.
 *
 * @param first Place of the first occurrence to look at.
 */
export function readChoices(
  reading: IReading,
  first: number = 0,
): readonly IReadingChoice[] {
  const entries: readonly IReadingEntry[] = reading.entries.slice(first);
  const conditions: ReadonlyMap<IReadingEntry, IReadingChoice["when"]> = new Map(
    entries.flatMap((entry) => {
      const { node, open } = entry;
      if (node.type !== "choice" || open === false) return [];
      return [
        [entry, node.groups.map(({ when }, group: number) => (when === undefined ? null : readWhen(reading, entry, node, group, when)))] as const,
      ];
    }),
  );
  return entries.flatMap((entry: IReadingEntry): readonly IReadingChoice[] => {
    const { node, inside, address } = entry;
    if (node.type !== "choice") return [];
    const visit = (group: number): IReadingTrial => {
      reading.debit?.("attempts");
      const trial = readTrial(reading, entry, node, group);
      readChoices(trial.reading, reading.entries.length);
      return trial;
    };
    const when: IReadingChoice["when"] | undefined = conditions.get(entry);
    if (when !== undefined)
      return [{ entry, when, trials: node.groups.map((
      _,
      group: number,
    ) => visit(group)) }];
    if (
      isLateChoice(node) === false &&
      address.passes.some((pass: number): boolean => pass > 0) === false
    )
      node.groups.forEach(({ id }, group: number): void => {
        const taken: string | undefined = inside[0]?.entries.values().next().value?.address.path[address.path.length];
        if (id !== taken) visit(group);
      });
    return [];
  });
}
