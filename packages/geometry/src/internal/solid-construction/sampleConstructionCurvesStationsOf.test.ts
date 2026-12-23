import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sampleConstructionCurvesStationsOf } from "./sampleConstructionCurvesStationsOf";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";

describe("sampleConstructionCurvesStationsOf", () => {
  const layers = (...ys: number[]): IAutoMovieLoftChain.ILayer[] => ys.map((y) => ({ y, coefficients: [], slopes: [] }));

  test("cuts each interval between the range's ends and inner layers into equal steps", () => {
    assert.deepEqual(sampleConstructionCurvesStationsOf(layers(-10, 4, 30), 0, 8, 2), [
      [0, 2, 4, 6, 8],
      [-1, -1, 1, -1, -1],
    ]);
  });

  test("gives a range end the ordinal of the layer on it", () => {
    assert.deepEqual(sampleConstructionCurvesStationsOf(layers(0, 4, 8), 0, 8, 1), [
      [0, 4, 8],
      [0, 1, 2],
    ]);
  });

  test("reads one station for an empty range", () => {
    assert.deepEqual(sampleConstructionCurvesStationsOf(layers(5), 3, 3, 4), [[3], [-1]]);
  });
});
