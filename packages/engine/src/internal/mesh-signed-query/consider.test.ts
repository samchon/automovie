import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { consider } from "./consider";
import type { IBest } from "./IBest";
import type { IEdge } from "./IEdge";
import type { ISignedMeshNormal } from "./ISignedMeshNormal";
import type { ITriangle } from "./ITriangle";

// Triangle id over corners 0 (0, 0, 0), 1 (1, 0, 0), 2 (0, 1, 0); edge 0-1 is a rim, the others are shared.
const edge = (low: number, high: number, count: number): IEdge => ({ low, high, normal: { raw: [0, 0, 2], unit: [0, 0, 1] }, count, balance: 0 });
const triangle = (id: number): ITriangle => {
  const e01: IEdge = edge(0, 1, 1);
  const e12: IEdge = edge(1, 2, 2);
  const e02: IEdge = edge(0, 2, 2);
  return {
    id, a: [0, 0, 0], ab: [1, 0, 0], ac: [0, 1, 0], normal: { raw: [0, 0, 1], unit: [0, 0, 1] },
    aa: 1, bb: 1, abac: 0, determinant: 1,
    segments: [
      { from: 0, to: 1, point: [0, 0, 0], direction: [1, 0, 0], length2: 1, edge: e01 },
      { from: 1, to: 2, point: [1, 0, 0], direction: [-1, 1, 0], length2: 2, edge: e12 },
      { from: 2, to: 0, point: [0, 1, 0], direction: [0, -1, 0], length2: 1, edge: e02 },
    ],
    low: [0, 0, 0], high: [1, 1, 0], centre: [0.5, 0.5, 0],
  };
};
const NORMALS: ISignedMeshNormal[] = [0, 1, 2].map((vertex: number): ISignedMeshNormal => ({ raw: [vertex, 0, 1], unit: [vertex, 0, 1] }));
const empty = (): IBest => ({ seed: undefined, hit: undefined, point: [0, 0, 0], normal: undefined, distance2: Infinity, triangle: Infinity, feature: "face", boundary: false });

describe("consider", () => {
  test("projects a point over the interior onto the face", () => {
    const best: IBest = empty();
    const t: ITriangle = triangle(0);
    consider([0.25, 0.25, 2], t, NORMALS, new Set([0, 1]), best);
    assert.deepEqual([best.distance2, best.point, best.feature, best.boundary, best.triangle], [4, [0.25, 0.25, 0], "face", false, 0]);
    assert.equal(best.normal, t.normal);
  });

  test("clamps to the nearest edge and reports whether that edge is a rim", () => {
    const best: IBest = empty();
    const t: ITriangle = triangle(0);
    consider([0.5, -1, 0], t, NORMALS, new Set([0, 1]), best);
    assert.deepEqual([best.distance2, best.point, best.feature, best.boundary], [1, [0.5, 0, 0], "edge", true]);
    assert.equal(best.normal, t.segments[0]!.edge.normal);
    consider([1, 1, 0], t, NORMALS, new Set([0, 1]), (best.distance2 = Infinity, best));
    assert.deepEqual([best.distance2, best.point, best.feature, best.boundary], [0.5, [0.5, 0.5, 0], "edge", false]);
  });

  test("names a corner by its vertex normal and rim membership", () => {
    const best: IBest = empty();
    consider([-1, -1, 0], triangle(0), NORMALS, new Set([1]), best);
    assert.deepEqual([best.distance2, best.point, best.feature, best.boundary], [2, [0, 0, 0], "vertex", false]);
    assert.equal(best.normal, NORMALS[0]);
  });

  test("keeps a nearer best and breaks exact ties toward the lower triangle", () => {
    const best: IBest = empty();
    consider([0.25, 0.25, 2], triangle(3), NORMALS, new Set(), best);
    consider([0.25, 0.25, 2], triangle(5), NORMALS, new Set(), best);
    assert.equal(best.triangle, 3);
    consider([0.25, 0.25, 2], triangle(1), NORMALS, new Set(), best);
    assert.equal(best.triangle, 1);
    best.distance2 = 1;
    consider([0.25, 0.25, 2], triangle(0), NORMALS, new Set(), best);
    assert.equal(best.triangle, 1);
  });
});
