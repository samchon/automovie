import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { boundCycle } from "./boundCycle";
import { checkMirrors } from "./checkMirrors";
import { choiceMoment } from "./choiceMoment";
import { findStop } from "./findStop";
import { readStatement } from "./readStatement";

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
): readonly IAutoMovieResolvedStatement[] {
  return reading.entries.slice(first).flatMap(
    (entry: IReadingEntry): readonly IAutoMovieResolvedStatement[] => {
      const { node, number, segments } = entry;
      findStop(reading, entry);
      if (node.type === "group")
        checkMirrors(reading, segments, node.symmetries);
      if (node.type === "cycle") boundCycle(reading, entry, node);
      if (node.type === "choice") choiceMoment(reading, entry);
      const statement: IAutoMovieResolvedStatement | null = number < 0
        ? null
        : readStatement(reading, entry);
      return statement === null ? [] : [statement];
    },
  );
}
