import {
  AutoMovieGeometryPlainContentOperations as Plain,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type { IAutoMovieCompilerDependency } from "@automovie/interface";

import type { IRecord } from "./IRecord";

/** Capture values only. A planned eviction can give the same loan two addresses. */
export function traceLoans(
  children: Iterable<IRecord>,
  read: (child: IRecord) => IAutoMovieCompilerDependency,
): string | null {
  const distinct = new Set<string>();
  for (const child of children) {
    const dependency = read(child);
    if (!dependency.complete || dependency.digest === null) return null;
    distinct.add(dependency.digest);
  }
  return Plain.digestPlainContent([...distinct].sort(AutoMovieGeometryText.compareCodeUnits));
}
