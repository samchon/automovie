import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sampleVehicleRollGrid } from "./sampleVehicleRollGrid";

describe("sampleVehicleRollGrid", () => {
  test("cuts every knot interval into four equal pieces and keeps the knots", () => {
    assert.deepEqual(sampleVehicleRollGrid([0, 4, 6]), [0, 1, 2, 3, 4, 4.5, 5, 5.5, 6]);
  });

  test("keeps a lone knot", () => {
    assert.deepEqual(sampleVehicleRollGrid([2.5]), [2.5]);
  });

  test("lands exactly on each later knot, not on a rounded sum", () => {
    const knots: number[] = [0.1, 0.7, 1.3];
    const edges: number[] = sampleVehicleRollGrid(knots);
    assert.equal(edges.length, 9);
    assert.equal(edges[4], 0.7);
    assert.equal(edges[8], 1.3);
  });
});
