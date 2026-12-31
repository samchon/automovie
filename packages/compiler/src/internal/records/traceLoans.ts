import type { IAutoMovieCompilerDependency } from "@automovie/interface";

import type { IAutoMovieCompilerJobRequest } from "../../session";
import type { IRecord } from "./IRecord";
import { digestLoans } from "./digestLoans";

/** Capture values only. A planned eviction can give the same loan two addresses. */
export function traceLoans(
  children: Iterable<IRecord>,
  read: (child: IRecord) => IAutoMovieCompilerDependency,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): string | null {
  const distinct = new Set<string>();
  for (const child of children) {
    trial?.debit("dependencies");
    const dependency = read(child);
    if (!dependency.complete || dependency.digest === null) return null;
    distinct.add(dependency.digest);
  }
  return digestLoans(distinct, trial);
}

