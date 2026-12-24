import type { AutoMovieExportMetric, IAutoMovieExportObservation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { mergeExportEvidence } from "./mergeExportEvidence";

function observed(metric: AutoMovieExportMetric, maximum: number): IAutoMovieExportObservation {
  return { type: "measured", metric, maximum, bound: maximum, witness: [String(maximum)] };
}

test("mergeExportEvidence keeps the greatest observation of each metric", (): void => {
  assert.deepEqual(
    mergeExportEvidence([observed("uv-component", 1), observed("normal-component", 0), observed("uv-component", 3), observed("uv-component", 2)]),
    [observed("uv-component", 3), observed("normal-component", 0)],
  );
});
