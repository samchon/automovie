import type { IAutoMovieViolationCollector } from "@automovie/interface";

import type { IRegistryRecord } from "./IRegistryRecord";

/**
 * Report every declaration of an id after its first.
 */
export function reportDuplicates<Value>(
  indexed: ReadonlyMap<string, readonly IRegistryRecord<Value>[]>,
  path: string,
  field: string,
  label: string,
  out: IAutoMovieViolationCollector,
): void {
  for (const [id, matches] of indexed)
    for (const match of matches.slice(1))
      out.push(
        "type",
        `${path}[${match.index}].${field}`,
        `${label} "${id}" is duplicated`,
        id,
      );
}
