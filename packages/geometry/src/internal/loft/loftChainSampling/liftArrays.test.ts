import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { liftArrays } from "./liftArrays";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

describe("liftArrays", () => {
  test("reads a layer's own lift values and slopes", () => {
    const layer: IAutoMovieLoftChain.ILayer = {
      y: 0,
      coefficients: [0, 0, 0, 0],
      slopes: [0, 0, 0, 0],
      lift: [1, 2],
      liftSlopes: [3, 4],
    };
    assert.deepEqual(liftArrays(layer), [
      [1, 2],
      [3, 4],
    ]);
  });

  test("reads zero lift with one control per coefficient pair where a layer has none", () => {
    const layer: IAutoMovieLoftChain.ILayer = {
      y: 0,
      coefficients: [5, 6, 7, 8, 9, 10],
      slopes: [0, 0, 0, 0, 0, 0],
    };
    assert.deepEqual(liftArrays(layer), [
      [0, 0, 0],
      [0, 0, 0],
    ]);
  });
});
