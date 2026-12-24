import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidMeshLoopArc } from "./solidMeshLoopArc";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

const mesh = (positions: number[]): IAutoMovieSolidMesh.IMesh => ({ positions, indices: [], coordinates: [], owners: [] });
const close = (a: number[], b: number[]): boolean =>
  a.length === b.length && a.every((x: number, k: number): boolean => Math.abs(x - b[k]!) < 1e-15);

describe("solidMeshLoopArc", () => {
  test("maps the closed loop's cumulative arc length onto one turn", () => {
    // A 3-4-5 triangle: cumulative 0, 3, 7 of 12.
    const arc: number[] = solidMeshLoopArc(mesh([0, 0, 0, 3, 0, 0, 3, 4, 0]), [0, 1, 2]);
    assert(close(arc, [0, Math.PI / 2, (7 * Math.PI) / 6]), arc.join());
    // The ids pick and order the vertices.
    const square: number[] = solidMeshLoopArc(mesh([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), [3, 2, 1, 0]);
    assert(close(square, [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]), square.join());
  });

  test("returns zeros for a loop of no length", () => {
    assert.deepEqual(solidMeshLoopArc(mesh([1, 2, 3, 1, 2, 3]), [0, 1]), [0, 0]);
  });
});
