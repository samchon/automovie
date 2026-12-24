import type { IAutoMovieCompilerExecution } from "../../session";
import type { IRecord } from "./IRecord";

/** Describe work on a record for an observer. */
export function workOf(
  record: IRecord,
  type: IAutoMovieCompilerExecution["type"],
  revision: number,
): IAutoMovieCompilerExecution {
  return {
    type,
    name: record.query.name,
    entry: record.entry,
    revision,
    ...(record.key.occurrence && { occurrence: structuredClone(record.key.occurrence) }),
  };
}
