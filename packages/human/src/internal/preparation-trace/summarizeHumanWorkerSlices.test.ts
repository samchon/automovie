import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanWorkerSlice } from "./IHumanWorkerSlice";
import { summarizeHumanWorkerSlices } from "./summarizeHumanWorkerSlices";

test("parallel dispatches pay the union of active windows including a failed tail", () => {
  const slices: IHumanWorkerSlice[] = [
    { worker: 1, operation: "fit", startMs: 4, endMs: 9, cpuMs: 4, outputBytes: 8, failed: false },
    { worker: 0, operation: "piece", startMs: 1, endMs: 6, cpuMs: 5, outputBytes: 32, failed: false },
    { worker: 2, operation: "piece", startMs: 2, endMs: 3, cpuMs: 1, outputBytes: 4, failed: false },
    { worker: 1, operation: "wave", startMs: 12, endMs: 14, cpuMs: 2, outputBytes: 0, failed: true },
  ];
  assert.deepEqual(summarizeHumanWorkerSlices(slices), {
    activeMs: 10, cpuMs: 12, outputBytes: 44, failures: 1,
  });
  assert.equal(slices[0]?.startMs, 4);
  assert.equal(summarizeHumanWorkerSlices([]).activeMs, 0);
});
