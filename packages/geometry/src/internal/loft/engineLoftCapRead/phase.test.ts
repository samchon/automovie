import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { phase } from "./phase";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

const chain: IAutoMovieLoftChain = {
  name: "column",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: 0, coefficients: [], slopes: [] },
    { y: 10, coefficients: [], slopes: [] },
  ],
  pole: { end: "top", point: [0, 12, 0] },
};

describe("phase", () => {
  test("prepares no cap reader inside the layers or without a retained source", () => {
    assert.deepEqual(phase(chain, 0), { success: true, value: null });
    assert.deepEqual(phase(chain, 10), { success: true, value: null });
    assert.deepEqual(phase(chain, 11), { success: true, value: null });
  });
});
