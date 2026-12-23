import { GCProfiler } from "node:v8";

/** Begin a record of the garbage collections. */
export function startHeapProfiler(): GCProfiler {
  const profiler: GCProfiler = new GCProfiler();
  profiler.start();
  return profiler;
}
