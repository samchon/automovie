import { GCProfiler, getHeapStatistics } from "node:v8";
import { afterAll, afterEach } from "vitest";

import type { IHeapUse } from "./IHeapUse";
import { readHeapUse } from "./readHeapUse";

/*
 * Record the heap use of each test and its file in their Vitest metadata.
 * Vitest runs this setup again for every test file, before it loads the file,
 * so loading counts toward the file and its first test.
 */
let profiler: GCProfiler = start();
let peak: number = 0;

afterEach(({ task }): void => {
  Object.assign(task.meta, { heap: read() });
});

afterAll(({}, suite): void => {
  const heap: IHeapUse = read();
  profiler.stop();
  Object.assign(suite.meta, { heap: { ...heap, peak } });
});

/** Close the span since the last reading and open the next one. */
function read(): IHeapUse {
  const heap: IHeapUse = readHeapUse(
    profiler.stop()?.statistics ?? [],
    getHeapStatistics().used_heap_size,
  );
  peak = Math.max(peak, heap.peak);
  profiler = start();
  return heap;
}

function start(): GCProfiler {
  const next: GCProfiler = new GCProfiler();
  next.start();
  return next;
}
