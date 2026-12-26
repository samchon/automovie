import type { IAutoMovieCompilerExecution } from "../../session";
import type { IRecord } from "./IRecord";

/** Describe work on a record for an observer, attributed to the current request entry. */
export function workOf(
  record: IRecord,
  type: IAutoMovieCompilerExecution["type"],
  revision: number,
  entry: string = record.entry,
): IAutoMovieCompilerExecution {
  return {
    type,
    name: record.query.name,
    entry,
    revision,
  };
}
