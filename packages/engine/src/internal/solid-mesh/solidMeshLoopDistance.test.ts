import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshLoopDistance } from "./solidMeshLoopDistance";

const SQUARE: [number, number][] = [[0, 0], [2, 0], [2, 2], [0, 2]];

describe("solidMeshLoopDistance", (): void => {
  test("returns the least metric distance to the closed polygon", (): void => {
    const loop = { chart: SQUARE };
    assert.equal(solidMeshLoopDistance(loop, 1, 0.5, 1, 0, 1, undefined), 0.5);
    assert.equal(solidMeshLoopDistance(loop, 3, 3, 1, 0, 1, undefined), Math.SQRT2);
    // The closing edge (0,2)-(0,0) is read.
    assert.equal(solidMeshLoopDistance(loop, -0.25, 1, 1, 0, 1, undefined), 0.25);
    // A stretched first axis scales distances along u by sqrt(E).
    assert.equal(solidMeshLoopDistance(loop, -0.25, 1, 4, 0, 1, undefined), 0.5);
  });

  test("lifts phases to the nearest period copy", (): void => {
    const loop = { chart: [[0, 0.5], [1, 0.5], [1, 9.5], [0, 9.5]] as [number, number][] };
    // With period 10 the edges between phases 9.5 and 0.5 wrap across the seam.
    assert.ok(Math.abs(solidMeshLoopDistance(loop, 0.5, 0.25, 1, 0, 1, 10) - 0.25) < 1e-15);
    assert.equal(solidMeshLoopDistance(loop, 0.5, 0.25, 1, 0, 1, undefined), 0.25);
    assert.ok(Math.abs(solidMeshLoopDistance(loop, 0.5, 9.9, 1, 0, 1, 10) - 0.4) < 1e-12);
  });

  test("prepared differences replace the per-edge subtractions", (): void => {
    const loop = { chart: SQUARE };
    const deltas: Float64Array = Float64Array.from([2, 0, 0, 2, -2, 0, 0, -2]);
    assert.equal(solidMeshLoopDistance(loop, 1, 0.5, 1, 0, 1, undefined, deltas), 0.5);
    assert.equal(solidMeshLoopDistance(loop, 3, 3, 1, 0, 1, undefined, deltas), Math.SQRT2);
  });
});
