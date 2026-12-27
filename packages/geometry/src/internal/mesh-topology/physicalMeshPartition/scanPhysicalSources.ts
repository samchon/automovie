import type { IAutoMovieMeshPhysicalSource } from "@automovie/interface";

/** Admit each source run once, saving its start only for indexed reads. */
export function scanPhysicalSources(
  sources: readonly IAutoMovieMeshPhysicalSource[],
  starts: number[] | null,
  report?: (
    index: number,
    reason: "source" | "count" | "range" | "total",
  ) => void,
): number | null {
  const last: number = Number.MAX_SAFE_INTEGER;
  let total: number | null = 0;
  for (let index: number = 0; index < sources.length; ++index) {
    const { domain, id, count = 1 } = sources[index]!;
    const validId: boolean = id >= 0 && Number.isSafeInteger(id);
    if (!domain.trim() || !validId) {
      if (!report)
        throw new Error("Mesh physicalVertices sources need nonnegative safe integer IDs and nonblank domains.");
      report(index, "source");
    }
    if (!Number.isSafeInteger(count) || count < 1) {
      if (!report)
        throw new Error("Mesh physicalVertices sources need positive safe integer counts.");
      report(index, "count");
      total = null;
      continue;
    }
    // Subtract first so a rounded sum cannot make an extra point fit.
    if (validId && id > last - (count - 1)) {
      if (!report)
        throw new Error("Mesh physicalVertices sources need nonnegative safe integer IDs throughout each run.");
      report(index, "range");
    }
    if (total === null) continue;
    if (count > last - total) {
      if (!report)
        throw new Error("Mesh physicalVertices source count exceeds the safe integer range.");
      report(index, "total");
      total = null;
      continue;
    }
    starts?.push(total);
    total += count;
  }
  return total;
}
