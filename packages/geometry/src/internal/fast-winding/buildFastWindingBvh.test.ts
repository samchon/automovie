import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createMeshWindingQuery } from "../mesh-winding/createMeshWindingQuery";
import type { IFastWindingBvh } from "./IFastWindingBvh";
import { buildFastWindingBvh } from "./buildFastWindingBvh";

/** Boxes without extent at the given places. */
const at = (places: readonly (readonly [number, number, number])[]): Float64Array =>
  Float64Array.from(places.flatMap((place) => [...place, ...place]));

/** The depth of the deepest leaf, and how many primitives all splits together pass on. */
const walk = (bvh: IFastWindingBvh): { depth: number; passed: number; seen: number[] } => {
  const seen: number[] = [];
  let depth: number = 0;
  let passed: number = 0;
  const visit = (node: number, level: number): number => {
    depth = Math.max(depth, level);
    const count: number = bvh.count[node]!;
    if (count > 0) {
      for (let k: number = 0; k < count; ++k) seen.push(bvh.order[bvh.start[node]! + k]!);
      return count;
    }
    const below: number = visit(bvh.left[node]!, level + 1) + visit(bvh.right[node]!, level + 1);
    passed += below;
    return below;
  };
  visit(0, 0);
  return { depth, passed, seen: seen.sort((a, b) => a - b) };
};

test.each([64, 512, 1024])("splits %i centroids that crowd toward one place without falling behind", (count) => {
  // Each lies half as far from the origin as the one before, so a middle leaves one alone.
  const crowd = Array.from({ length: count }, (_, k) =>
    [Math.pow(2, 500 - (k * 1000) / count), 0, 0] as const);
  const bvh: IFastWindingBvh = buildFastWindingBvh(count, at(crowd));
  const { depth, passed, seen } = walk(bvh);
  const levels: number = 32 + Math.ceil(Math.log2(count));
  assert.ok(depth <= levels, `${depth} levels`);
  assert.ok(passed <= levels * count, `${passed} centroids passed on`);
  assert.deepEqual(seen, crowd.map((_, k) => k));
  assert.ok(bvh.maxLeafCount <= 4);
});

test("halves coincident centroids and splits even ones at their middle", () => {
  const same: IFastWindingBvh = buildFastWindingBvh(64, at(Array.from({ length: 64 }, () => [1, 2, 3])));
  assert.equal(walk(same).depth, 4);
  assert.deepEqual(walk(same).seen, Array.from({ length: 64 }, (_, k) => k));
  // Nine near one end and three at the other: the middle parts them, where a median would not.
  const apart = Array.from({ length: 12 }, (_, k) => [k < 9 ? 0.1 * k : 10, 0, 0] as const);
  const bvh: IFastWindingBvh = buildFastWindingBvh(12, at(apart));
  assert.equal(bvh.count[bvh.right[0]!], 3);
  assert.equal(buildFastWindingBvh(0, new Float64Array(0)).nodeCount, 1);
});

test("winds an open fan whose triangles crowd toward one place as their direct sum does", () => {
  // A strip of 200 triangles, each 0.7 times as wide as the one before.
  const positions: number[] = [];
  const indices: number[] = [];
  for (let k: number = 0, x: number = 1; k <= 200; ++k, x *= 0.7) {
    positions.push(x, -0.5 * x, 0, x, 0.5 * x, 0);
    if (k < 200) indices.push(2 * k, 2 * k + 1, 2 * k + 2);
  }
  const mesh = (triangles: number[]): IAutoMovieMesh =>
    ({ positions, normals: null, indices: triangles, uvs: null, skin: null }) as IAutoMovieMesh;
  const whole = createMeshWindingQuery(mesh(indices));
  // Pieces of at most 32 triangles are summed one by one.
  const pieces = Array.from({ length: 10 }, (_, k) =>
    createMeshWindingQuery(mesh(indices.slice(60 * k, 60 * (k + 1)))));
  for (const point of [[0.5, 0, 0.2], [0.01, 0.002, 0.004], [-0.1, 0, 0.05], [0.7, 0.3, -1]]) {
    const direct: number = pieces.reduce((sum, query) => sum + query(point).winding, 0);
    assert.ok(Math.abs(whole(point).winding - direct) <= 1e-3, `${whole(point).winding} against ${direct}`);
  }
});
