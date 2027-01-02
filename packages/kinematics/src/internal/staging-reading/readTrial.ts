import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingChoice,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingTrial } from "./IReadingTrial";
import { admitManner } from "./admitManner";
import { boundTracks } from "./boundTracks";
import { boundWays } from "./boundWays";
import { listStatements } from "./listStatements";
import { partRelations } from "./partRelations";
import { readEntries } from "./readEntries";
import { settleWindings } from "./settleWindings";

/**
 * Read one group of a choice as if it had been taken, without a trace in the reading.
 *
 * Its faults go to the report. The caller visits choices in it after its bounds are known.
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
    operands: undefined,
    shared: reading.shared && new Map(reading.shared),
    open: [...reading.open],
    openSet: undefined,
    cycleMembers: undefined,
    resolvedEdges: undefined,
    tableRows: reading.tableRows ??= new Map(),
    mannerTargets: undefined,
    pendingManners: new Map(),
    resolved: undefined,
    offsetTies: undefined,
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
        label: null,
        entries: new Map(),
        cycle: null,
        pass: 0,
      },
    },
  );
  settleWindings(trial, reading.entries.length);
  partRelations(trial, reading.entries.length);
  const read: IAutoMovieResolvedStatement[] = readEntries(
    trial,
    reading.entries.length,
  );
  boundWays(trial, read);
  boundTracks(trial);
  if (reading.resolved && read.length === trial.numbered.length - reading.numbered.length) {
    // Trial entries retain the numbers of the enclosing declarations.
    // Only the suffix belongs to this trial, including its own bounds.
    trial.resolved = [...reading.resolved, ...read];
    admitManner.confirm(trial, trial.resolved);
  }
  return { reading: trial, statements: read };
}
