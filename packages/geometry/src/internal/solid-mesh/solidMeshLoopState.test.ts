import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISolidMeshLoopState } from "./ISolidMeshLoopState";
import { solidMeshLoopState } from "./solidMeshLoopState";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

function loopOf(chart: [number, number][]): IAutoMovieSolidMesh.ILoop {
  return { kind: "hole", vertices: chart.map((_: [number, number], k: number): number => k), chart };
}

describe("solidMeshLoopState", (): void => {
  test("copies the chart and prepares differences and box", (): void => {
    const loop: IAutoMovieSolidMesh.ILoop = loopOf([[1, 1], [3, 1], [3, 2], [1, 2]]);
    const state: ISolidMeshLoopState = solidMeshLoopState(loop, undefined);
    assert.deepEqual(state.chart, { kind: "hole", chart: [[1, 1], [3, 1], [3, 2], [1, 2]] });
    assert.notEqual(state.chart.chart, loop.chart);
    assert.notEqual(state.chart.chart[0], loop.chart[0]);
    assert.deepEqual([...state.deltas], [2, 0, 0, 1, -2, 0, 0, -1]);
    assert.deepEqual(state.box, [1, 3, 1.5, 0.5]);
  });

  test("unwraps phases across the period seam", (): void => {
    const loop: IAutoMovieSolidMesh.ILoop = loopOf([[0, 9], [1, 9], [1, 1], [0, 1]]);
    const state: ISolidMeshLoopState = solidMeshLoopState(loop, 10);
    // Phase 1 lifts to 11, so the walk spans 9..11 around the seam.
    assert.deepEqual([...state.deltas], [1, 0, 0, 2, -1, 0, 0, -2]);
    assert.deepEqual(state.box, [0, 1, 10, 1]);
  });

  test("a loop spanning half a period or more has no phase box", (): void => {
    const loop: IAutoMovieSolidMesh.ILoop = loopOf([[0, 0], [1, 0], [1, 2], [1, 4], [0, 4], [0, 2]]);
    const state: ISolidMeshLoopState = solidMeshLoopState(loop, 8);
    assert.deepEqual(state.box, [0, 1, 0, Infinity]);
  });

  test("the side predicate reads the copied chart", (): void => {
    const loop: IAutoMovieSolidMesh.ILoop = loopOf([[1, 1], [3, 1], [3, 2], [1, 2]]);
    const state: ISolidMeshLoopState = solidMeshLoopState(loop, undefined);
    const inside: boolean = state.side(2, 1.5);
    loop.chart[0]![0] = 100;
    assert.equal(state.side(2, 1.5), inside);
    assert.notEqual(state.side(2, 1.5), state.side(10, 10));
  });
});
