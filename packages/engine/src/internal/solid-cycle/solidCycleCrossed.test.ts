import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidCycleCrossed } from "./solidCycleCrossed";

describe("solidCycleCrossed", () => {
  const square = { chart: [[1, 1], [2, 1], [2, 2], [1, 2]] as [number, number][] };
  test("reads odd parity inside the polygon and even parity outside", () => {
    assert.equal(solidCycleCrossed(square, 1.5, 1.5), true);
    assert.equal(solidCycleCrossed(square, 0.5, 1.5), false);
    assert.equal(solidCycleCrossed(square, 2.5, 1.5), false);
    assert.equal(solidCycleCrossed(square, 1.5, 2.5), false);
  });
});
