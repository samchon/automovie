import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { boundCycle } from "./boundCycle";
import { checkMirrors } from "./checkMirrors";
import { choiceMoment } from "./choiceMoment";
import { findStop } from "./findStop";
import { prepareWindow } from "./prepareWindow";
import { readStatement } from "./readStatement";
import { tieMoments } from "./tieMoments";

/**
 * Read all occurrences that were listed, from one of them on.
 *
 * Without a fault the statements stand in the order of their numbers.
 *
 * @param first Place of the first one to read.
 */
export function readEntries(
  reading: IReading,
  first: number = 0,
): IAutoMovieResolvedStatement[] {
  const statements: (IAutoMovieResolvedStatement | null)[] = [];
  const pending: ((ties: ReturnType<typeof tieMoments>) => void)[] = [];
  for (let i: number = first; i < reading.entries.length; ++i) {
    const entry: IReadingEntry = reading.entries[i]!;
    const { node, number, segments } = entry;
    findStop(reading, entry);
    if (node.type === "group") checkMirrors(reading, segments, node.symmetries);
    if (node.type === "cycle") boundCycle(reading, entry, node);
    if (node.type === "choice") choiceMoment(reading, entry);
    if (number < 0) continue;
    const select = prepareWindow(reading, entry);
    if (select === null) statements.push(readStatement(reading, entry));
    else {
      const index: number = statements.length;
      statements.push(null);
      pending.push((ties) => {
        select(ties);
        statements[index] = readStatement(reading, entry);
      });
    }
  }
  if (pending.length) {
    const ties = tieMoments(reading);
    for (const bind of pending) bind(ties);
  }
  return statements.filter((one): one is IAutoMovieResolvedStatement => one !== null);
}
