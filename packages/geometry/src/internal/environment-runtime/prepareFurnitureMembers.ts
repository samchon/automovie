import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentPieceRow,
} from "@automovie/interface";

import { stationPathKey } from "./stationPathKey";

/**
 * Match the authored group spelling at every possible segment boundary.
 * A slash can belong to the row, the literal key or the member itself.
 */
export function prepareFurnitureMembers(
  rows: readonly IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentPieceRow>[],
): (raw: string) => readonly IMember[] {
  const labels = new Map<typeof rows[number], Map<string, number>>();
  return (raw) => {
    const candidates: IMember[] = [];
    for (const row of rows) {
      const prefix: string = row.id + "-";
      if (!raw.startsWith(prefix)) continue;
      if (row.keys !== undefined ? row.count !== undefined :
        !Number.isSafeInteger(row.count) || row.count! <= 0 || row.count! > 0xffffffff) continue;
      const rest: string = raw.slice(prefix.length);
      for (const { id } of row.pieces) {
        const lead: boolean = id === row.lead;
        if (!lead && !rest.endsWith("/" + id)) continue;
        const label: string = lead ? rest : rest.slice(0, -id.length - 1);
        let index: number | undefined;
        if (row.keys) {
          let members = labels.get(row);
          if (!members) {
            members = new Map();
            for (const key of row.keys)
              if (key && key.trim() && !members.has(key)) members.set(key, members.size);
            labels.set(row, members);
          }
          index = members.get(label);
          if (index === undefined) continue;
        } else {
          index = Number(label) - 1;
          if (!Number.isSafeInteger(index) || index < 0 || index >= row.count! || String(index + 1) !== label)
            continue;
        }
        const group: string = prefix + label;
        candidates.push({
          row: row.id, index, member: id, name: stationPathKey(lead ? [group] : [group, id]),
        });
      }
    }
    return candidates;
  };
}

interface IMember {
  readonly row: string;
  readonly index: number;
  readonly member: string;
  readonly name: string;
}
