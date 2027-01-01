import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMeshCrossingQuery } from "../../geometry/intersection/AutoMovieGeometryMeshCrossingQuery";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { visitMeshSelfPairs } from "./visitMeshSelfPairs";

test("disjoint sheets with like normals stay within leaf work", (): void => {
  const count: number = 32;
  const positions: number[] = [];
  const normals: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const z: number = i * 1e-5;
    positions.push(0, 0, z, 1, 0, z, 0, 1, z);
    normals[3 * i + 2] = 1;
  }
  const tree: IRayHierarchy = buildRayHierarchy(
    positions,
    Array.from({ length: 3 * count }, (_: unknown, i: number): number => i),
  );
  function candidates(): Set<number> {
    const pairs: Set<number> = new Set();
    visitMeshSelfPairs(tree, tree.box, 0.001, 1e-15, (a: number, b: number): void => {
      pairs.add(Math.min(a, b) * count + Math.max(a, b));
    }, normals);
    return pairs;
  }
  const same: Set<number> = candidates();
  assert.ok(same.size <= (count * 3) / 2, `${same.size} candidates`);
  for (let i: number = count / 2; i < count; ++i) normals[3 * i + 2] = -1;
  const opposed: Set<number> = candidates();
  for (let i: number = 0; i < count / 2; ++i)
    for (let j: number = count / 2; j < count; ++j)
      assert.ok(opposed.has(i * count + j), `${i} against ${j}`);
});

test("bounds self traversal by the visited branches and pairs within separated leaves", () => {
  for (const n of [64, 128]) {
    const positions = Array.from({ length: n }, (_, i) =>
      [4 * i, 0, 0, 4 * i + 2, 0, 0, 4 * i, 2, 0]).flat();
    const indices = Array.from({ length: 3 * n }, (_, i) => i);
    const tree = buildRayHierarchy(positions, indices);
    let nodeReads = 0, pairs = 0;
    const leftChild = new Proxy(tree.leftChild, {
      get(values, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++nodeReads;
        return Reflect.get(values, key);
      },
    });
    visitMeshSelfPairs({ ...tree, leftChild }, tree.box, 0, 0, () => ++pairs, new Float64Array(0));
    // Each internal node produces its two children and one disjoint sibling pair.
    // A leaf holds at most four faces. A full scan would test n*(n-1)/2 pairs.
    assert.ok(nodeReads > 0 && nodeReads <= 2 * (1 + 3 * (n - 1)));
    assert.ok(pairs <= 3 * n / 2 && n * (n - 1) / 2 > 3 * n / 2);

    let builds = 0;
    const mesh = { positions, indices, normals: null, uvs: null, skin: null };
    const measure = AutoMovieGeometryMeshCrossingQuery.prepareSelf(mesh, () => ++builds);
    for (const cross of [false, true, true, false]) {
      const pose = positions.slice();
      if (cross) pose.splice(-9, 9, 0.5, 0.25, -1, 0.5, 0.75, -1, 0.5, 0.5, 1);
      let reads = 0;
      const observed = new Proxy(pose, {
        get(values, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(values, key, receiver);
        },
      });
      const contact = measure(observed);
      assert.equal(builds, 1);
      assert.deepEqual(contact, AutoMovieGeometryMeshCrossingQuery.prepareSelf({ ...mesh, positions: pose })(pose));
      assert.deepEqual(contact.crossings, cross ? [{ triangle: 0, other: n - 1, coplanar: false }] : []);
      assert.equal(reads, 9 * n);
      reads = 0;
      // A streaming measurement reads both candidate triangles directly.
      const streamed = AutoMovieGeometryMeshCrossingQuery.prepareSelf(mesh)(observed);
      assert.deepEqual(streamed, contact);
      assert.equal(reads, 9 * n + (cross ? 18 : 0));
    }
  }
});
