import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { validate } from "./validate";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

const layer: IAutoMovieLoftChain.ILayer = {
  y: 10,
  coefficients: [1, 2],
  slopes: [0, 0],
  coefficientSource: {
    parameter: { type: "root", pole: 12, end: "top" },
    slopes: [3, 4],
    curvatures: [5, 6],
    ends: {},
  },
};

describe("validate", () => {
  test("admits a layer without a source and a complete source", () => {
    validate({ ...layer, coefficientSource: undefined });
    validate(layer);
  });

  test("refuses a source without its map or with mismatched derivative widths", () => {
    const source = layer.coefficientSource!;
    for (const coefficientSource of [
      { ...source, parameter: undefined! },
      { ...source, slopes: [3] },
      { ...source, curvatures: [5, 6, 7] },
    ])
      assert.throws(
        () => validate({ ...layer, coefficientSource }),
        /coefficient source at station 10 has invalid parameter data/,
      );
  });
});
