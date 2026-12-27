import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingChoice,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingTrial } from "./IReadingTrial";
import { boundTracks } from "./boundTracks";
import { boundWays } from "./boundWays";
import { listStatements } from "./listStatements";
import { readChoices } from "./readChoices";
import { readEntries } from "./readEntries";

/**
 * Read one group of a choice as if it had been taken, without a trace in the reading.
 *
 * Its faults go to the report. Those of a choice in it are told too, although that choice is
 * only listed once this one was made.
 */
export function readTrial(
  reading: IReading,
  choice: IReadingEntry,
  { groups }: IAutoMovieStagingChoice,
  group: number,
): IReadingTrial {
  const { address: { path, passes }, segments, scope, phase, symmetries } = choice;
  const { id, statements } = groups[group]!;
  const trial: IReading = {
    ...reading,
    entries: [...reading.entries],
    numbered: [...reading.numbered],
    members: undefined,
    frames: undefined,
    manners: [...reading.manners],
    moments: [...reading.moments],
    durations: [...reading.durations],
    tracks: [],
    approaches: [],
    derived: new Map(reading.derived),
    bases: new Map(reading.bases),
    named: new Map(reading.named),
    order: null,
  };
  listStatements(
    trial,
    statements,
    [...segments, "groups", group, "statements"],
    {
      address: { path: [...path, id], passes },
      phase,
      symmetries,
      scope: {
        parent: scope,
        holder: choice,
        entries: new Map(),
        cycle: null,
        pass: 0,
      },
    },
  );
  const read: readonly IAutoMovieResolvedStatement[] = readEntries(
    trial,
    reading.entries.length,
  );
  boundWays(trial);
  boundTracks(trial);
  readChoices(trial, reading.entries.length);
  return { reading: trial, statements: read };
}
