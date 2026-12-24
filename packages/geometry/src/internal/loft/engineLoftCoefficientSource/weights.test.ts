import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { weights } from "./weights";
import type { IAutoMovieLoftCoefficientSource } from "../../../geometry/loft/IAutoMovieLoftCoefficientSource";

const end: IAutoMovieLoftCoefficientSource.IControls["a"] = { value: [0], slope: [0], curvature: [0] };
const controls: IAutoMovieLoftCoefficientSource.IControls = {
  a: end,
  b: end,
  weights: [
    [1, 0],
    [2, -2],
    [4, 8],
  ],
  change: [0.5, 3],
};

describe("weights", () => {
  test("returns the value weights as retained", () => {
    assert.equal(weights(controls, 0), controls.weights[0]);
  });

  test("chains the parameter derivatives into station derivatives", () => {
    // d/ds = c' d/dc and d2/ds2 = c'^2 d2/dc2 + c'' d/dc with c' = 0.5, c'' = 3.
    assert.deepEqual(weights(controls, 1), [1, -1]);
    assert.deepEqual(weights(controls, 2), [7, -4]);
  });

  test("refuses a station derivative at a pole", () => {
    assert.deepEqual(weights({ ...controls, change: null }, 0), [1, 0]);
    assert.throws(() => weights({ ...controls, change: null }, 1), /a pole has no physical-station coefficient 2-jet/);
    assert.throws(() => weights({ ...controls, change: null }, 2), /a pole has no physical-station coefficient 2-jet/);
  });
});
