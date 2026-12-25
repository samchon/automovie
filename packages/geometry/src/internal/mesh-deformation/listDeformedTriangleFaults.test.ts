import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listDeformedTriangleFaults } from "./listDeformedTriangleFaults";

describe("listDeformedTriangleFaults", () => {
  test("carries a direction through huge finite cofactors and none through an infinite one", (): void => {
    const slanted: number[] = [0, 0, 0, 0, 0, 1, 1, -1, 0];
    const large: number[] = [1.5e308, 0.6e308, 0, 0.6e308, 1.5e308, 0, 0, 0, 1];
    const unit: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    assert.deepEqual(
      listDeformedTriangleFaults(slanted, slanted, [0, 1, 2], [large, large, large]),
      [],
    );
    const faults = listDeformedTriangleFaults(
      slanted,
      slanted,
      [0, 1, 2],
      [[Infinity, 0, 0, 0, 1, 0, 0, 0, 1], unit, unit],
    );
    assert.deepEqual(faults.map((fault) => fault.triangle), [0]);
    assert.match(faults[0]!.reason, /cannot transport its source orientation through vertex 0/);
  });
});
