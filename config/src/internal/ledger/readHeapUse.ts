import type { GCProfilerResult } from "node:v8";

import type { IHeapUse } from "./IHeapUse";

/**
 * Read the heap use of a span from the collections that ran in it.
 *
 * @param collections The span's collections in order.
 * @param used The bytes in use when the span ended.
 */
export function readHeapUse(
  collections: GCProfilerResult["statistics"],
  used: number,
): IHeapUse {
  let peak: number = used;
  for (const { beforeGC } of collections)
    peak = Math.max(peak, beforeGC.heapStatistics.usedHeapSize);
  return {
    peak,
    kept: collections.at(-1)?.afterGC.heapStatistics.usedHeapSize ?? used,
  };
}
