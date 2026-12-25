import { getHeapStatistics, type GCProfiler } from "node:v8";
import {
  TestRunner,
  afterAll,
  afterEach,
  type RunnerTestFile,
  type TestContext,
} from "vitest";

import type { IHeapUse } from "./IHeapUse";
import { readHeapUse } from "./readHeapUse.ts";
import { startHeapProfiler } from "./startHeapProfiler.ts";

/** Record the heap use of each test and of its file in their Vitest metadata. */
export function recordHeapUse(): void {
  const file: RunnerTestFile = TestRunner.getCurrentSuite().file;
  let profiler: GCProfiler = startHeapProfiler();
  let peak: number = 0;

  /** Close the span since the last reading and open the next one. */
  function read(): IHeapUse {
    const heap: IHeapUse = readHeapUse(
      profiler.stop()?.statistics ?? [],
      getHeapStatistics().used_heap_size,
    );
    peak = Math.max(peak, heap.peak);
    profiler = startHeapProfiler();
    return heap;
  }

  afterEach(({ task }: TestContext): void => {
    Object.assign(task.meta, { heap: read() });
  });

  afterAll((): void => {
    const heap: IHeapUse = read();
    profiler.stop();
    Object.assign(file.meta, { heap: { ...heap, peak } });
  });
}
