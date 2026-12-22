import type { IHeapUse } from "./IHeapUse";

/** The use that `setupHeapUse` left in a task's metadata, absent when the worker died. */
export function heapOf(meta: object): { heap?: IHeapUse } {
  const { heap }: { heap?: IHeapUse } = meta;
  return heap === undefined ? {} : { heap };
}
