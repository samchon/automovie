import type { IAutoMovieMeshPhysicalSource } from "@automovie/interface";

import { scanPhysicalSources } from "./scanPhysicalSources";

/**
 * Count the points of the source table without building a lookup.
 *
 * @param sources Runs in reference order, including unused entries.
 * @param report Receive defects in entry order, first domain or starting
 *   ID, then length or final ID, then accumulated length. Omit to throw on
 *   the first defect.
 * @returns The reference limit, or null when a length or sum precludes
 *   counting. An invalid identity alone leaves the reference limit known.
 */
export function countPhysicalSources(
  sources: readonly IAutoMovieMeshPhysicalSource[],
  report?: (
    index: number,
    reason: "source" | "count" | "range" | "total",
  ) => void,
): number | null {
  return scanPhysicalSources(sources, null, report);
}
