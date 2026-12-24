import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { bind } from "./bind";
import type {
  IAutoMovieLoftSectionSourceFamily,
} from "../../../geometry/loft/IAutoMovieLoftSectionSourceFamily";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

const layer: IAutoMovieLoftChain.ILayer = { y: 3, coefficients: [1, 2], slopes: [0, 0] };
const field: IAutoMovieLoftSectionSourceFamily = {
  kind: "basis",
  order: 1,
  rows: [[1, 2], [0, 0], [0, 0]],
};

describe("bind", () => {
  test("binds independent copies of the family and the layer's snapshot", () => {
    const out = bind(layer, field);
    assert.deepEqual(out, {
      kind: "endpoint",
      field,
      snapshot: field,
      binding: { station: 3, value: [1, 2], slope: [0, 0], curvature: null, unavailable: null },
    });
    assert.notEqual(out.field, field);
    assert.notEqual(out.snapshot, out.field);
    assert.notEqual(out.binding.value, layer.coefficients);
  });

  test("refuses an incomplete family", () => {
    assert.throws(
      () => bind(layer, { kind: "basis", order: 2, rows: [[1, 2], [0, 0], [0, 0]] }),
      /complete generating family/,
    );
  });
});
