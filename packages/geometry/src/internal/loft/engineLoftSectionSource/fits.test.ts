import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fits } from "./fits";
import type {
  IAutoMovieLoftSectionSourceBinding,
} from "../../../geometry/loft/IAutoMovieLoftSectionSourceBinding";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

const layer: IAutoMovieLoftChain.ILayer = { y: 5, coefficients: [1, 2], slopes: [3, 4] };
const binding: IAutoMovieLoftSectionSourceBinding = {
  station: 5,
  value: [1, 2],
  slope: [3, 4],
  curvature: null,
  unavailable: null,
};

describe("fits", () => {
  test("matches a layer to its own snapshot", () => {
    assert.equal(fits(layer, binding), true);
    assert.equal(fits(layer, binding, 2), true);
    const curved: IAutoMovieLoftChain.ILayer = { ...layer, curvatures: [0, 1] };
    assert.equal(fits(curved, { ...binding, curvature: [0, 1] }), true);
  });

  test("refuses another station or width", () => {
    assert.equal(fits(layer, { ...binding, station: 5.5 }), false);
    assert.equal(fits(layer, binding, 4), false);
  });

  test("refuses a rewritten row", () => {
    assert.equal(fits({ ...layer, coefficients: [1, 2.5] }, binding), false);
    assert.equal(fits({ ...layer, slopes: [3, 0] }, binding), false);
    assert.equal(fits({ ...layer, curvatures: [0, 1] }, binding), false);
    assert.equal(fits(layer, { ...binding, curvature: [0, 1] }), false);
  });

  test("refuses empty, odd or mismatched rows", () => {
    assert.equal(fits({ y: 5, coefficients: [], slopes: [] }, { ...binding, value: [], slope: [] }), false);
    assert.equal(fits({ y: 5, coefficients: [1], slopes: [3] }, { ...binding, value: [1], slope: [3] }), false);
    assert.equal(fits({ ...layer, slopes: [3] }, { ...binding, slope: [3] }), false);
  });
});
