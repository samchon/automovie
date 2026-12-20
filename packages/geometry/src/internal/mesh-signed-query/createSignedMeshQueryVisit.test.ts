import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { boundMeshQueryPoint } from "../mesh-query-hierarchy/boundMeshQueryPoint";
import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import { consider } from "./consider";
import { createSignedMeshQueryVisit } from "./createSignedMeshQueryVisit";
import type { IBest } from "./IBest";
import type { ISignedMeshNormal } from "./ISignedMeshNormal";
import type { ITriangle } from "./ITriangle";

// Unit right triangles on a 4 x 4 lattice in z = 0, each with interior edges so every corner is shared.
const NORMAL: ISignedMeshNormal = { raw: [0, 0, 1], unit: [0, 0, 1] };
const triangles: ITriangle[] = [];
for (let j: number = 0; j < 4; ++j)
  for (let i: number = 0; i < 4; ++i) {
    const corners: number[][] = [[i, j, 0], [i + 1, j, 0], [i, j + 1, 0]];
    const edge = { low: 0, high: 1, normal: NORMAL, count: 2, balance: 0 };
    triangles.push({
      id: triangles.length, a: corners[0]!, ab: [1, 0, 0], ac: [0, 1, 0], normal: NORMAL, aa: 1, bb: 1, abac: 0, determinant: 1,
      segments: [0, 1, 2].map((k: number) => {
        const from: number[] = corners[k]!;
        const to: number[] = corners[(k + 1) % 3]!;
        const direction: number[] = to.map((value: number, axis: number): number => value - from[axis]!);
        return { from: 0, to: 0, point: from, direction, length2: direction[0]! ** 2 + direction[1]! ** 2, edge };
      }),
      low: [i, j, 0], high: [i + 1, j + 1, 0], centre: [i + 0.5, j + 0.5, 0],
    });
  }
const empty = (seed?: ITriangle): IBest => ({ seed, hit: undefined, point: [0, 0, 0], normal: undefined, distance2: Infinity, triangle: Infinity, feature: "face", boundary: false });
const NORMALS: ISignedMeshNormal[] = [NORMAL];

describe("createSignedMeshQueryVisit", () => {
  test("projects only boxes that can improve a seeded query", () => {
    const projections: number[] = [];
    const entries: ITriangle[] = triangles.map((triangle) => ({
      ...triangle,
      get aa(): number {
        projections.push(triangle.id);
        return triangle.aa;
      },
    }));
    const seed = entries.find((triangle) => triangle.id === 0)!;
    const root = buildMeshQueryHierarchy(entries);
    for (const x of [0.25, 1.25, 0.25]) {
      const point = [x, 0.25, 1];
      const best = empty(seed);
      consider(point, seed, NORMALS, new Set(), best);
      projections.length = 0;
      createSignedMeshQueryVisit(root, boundMeshQueryPoint(root, point), point, NORMALS, new Set(), best);
      assert.deepEqual(projections, x < 1 ? [] : [1]);
      assert.equal(best.triangle, x < 1 ? 0 : 1);
      assert.equal(best.distance2, 1);
    }
  });

  test("finds the same nearest triangle as an exhaustive scan", () => {
    const root = buildMeshQueryHierarchy(triangles);
    for (const point of [[0.2, 0.3, 1], [3.1, 2.2, -0.5], [-2, 5, 0.25], [2.6, 0.9, 0]]) {
      const pruned: IBest = empty();
      createSignedMeshQueryVisit(root, boundMeshQueryPoint(root, point), point, NORMALS, new Set(), pruned);
      const scanned: IBest = empty();
      for (const t of triangles) consider(point, t, NORMALS, new Set(), scanned);
      assert.deepEqual([pruned.triangle, pruned.distance2, pruned.point, pruned.feature], [scanned.triangle, scanned.distance2, scanned.point, scanned.feature]);
    }
  });

  test("skips a node whose bound exceeds the running best and never revisits the seed", () => {
    const root = buildMeshQueryHierarchy(triangles);
    const pruned: IBest = empty();
    pruned.distance2 = 0.5;
    createSignedMeshQueryVisit(root, 0.75, [0.2, 0.3, 1], NORMALS, new Set(), pruned);
    assert.equal(pruned.hit, undefined);
    // Without the seed, triangles 1 and 4 tie at 0.75^2 + 1 and the lower id wins.
    const seeded: IBest = empty(triangles[0]);
    createSignedMeshQueryVisit(root, boundMeshQueryPoint(root, [0.25, 0.25, 1]), [0.25, 0.25, 1], NORMALS, new Set(), seeded);
    assert.deepEqual([seeded.triangle, seeded.distance2], [1, 1.5625]);
  });
});
