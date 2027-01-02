import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { castRayHierarchy } from "./castRayHierarchy";
import { refitRayHierarchyBoxes } from "./refitRayHierarchyBoxes";

// Eight triangles in a row along x: triangle t spans (t,0,0), (t+0.5,0,0),
// (t,1,0). The build puts 0..3 and 4..7 in two leaves.
const ROW: number[] = Array.from({ length: 8 }, (_: unknown, t: number): number[] => [
  t, 0, 0,
  t + 0.5, 0, 0,
  t, 1, 0,
]).flat();
const INDICES: number[] = Array.from({ length: 24 }, (_: unknown, i: number): number => i);

describe("refitRayHierarchyBoxes", (): void => {
  test("reproduces the initial bounds at the initial positions", (): void => {
    const tree: IRayHierarchy = buildRayHierarchy(ROW, INDICES);
    assert.deepEqual([...refitRayHierarchyBoxes(tree, ROW, INDICES)], [...tree.box]);
  });

  test("rescans leaves and merges parents over moved corners", (): void => {
    const tree: IRayHierarchy = buildRayHierarchy(ROW, INDICES);
    assert.deepEqual([...tree.leftChild], [1, -1, -1]);
    const moved: number[] = ROW.map((value: number, i: number): number =>
      i % 3 === 0 ? value + 10 : value,
    );
    // Lift the third corner of triangle 7 to z = 3.
    moved[3 * 23 + 2] = 3;
    const triangles: Float64Array = new Float64Array(6 * 8);
    assert.deepEqual(
      [...refitRayHierarchyBoxes(tree, moved, INDICES, triangles)],
      [
        10, 0, 0, 17.5, 1, 3,
        10, 0, 0, 13.5, 1, 0,
        14, 0, 0, 17.5, 1, 3,
      ],
    );
    assert.deepEqual([...triangles.subarray(42)], [17, 0, 0, 17.5, 1, 3]);
  });

  test("leaves an empty hierarchy empty", (): void => {
    assert.equal(refitRayHierarchyBoxes(buildRayHierarchy([], []), [], []).length, 0);
  });

  test("refits the leaves of named vertices as a whole refit does", (): void => {
    // A fan whose faces all hold vertex 0, so its move reaches every leaf.
    const spokes: number = 32;
    const rest: number[] = [0, 0, 0];
    for (let i: number = 0; i <= spokes; ++i) rest.push(i + 1, i % 3, i % 5);
    const indices: number[] = Array.from({ length: spokes }, (_: unknown, i: number): number[] =>
      [0, i + 1, i + 2]).flat();
    const tree: IRayHierarchy = buildRayHierarchy(rest, indices);
    const edit = (values: readonly number[], vertex: number, place: readonly number[]): number[] =>
      values.map((value: number, k: number): number =>
        Math.floor(k / 3) === vertex ? place[k % 3]! : value);
    const rim: number[] = edit(rest, 7, [40, -8, 9]);
    const zero: number[] = edit(rim, 0, [-0, -0, -0]);
    const poses: readonly (readonly number[])[] = [
      rest, rim, zero, edit(zero, 0, [-3, 50, -1]), zero, rim, rest, rest,
    ];
    for (const stride of [1, 3] as const) {
      const offsets: readonly number[] = stride === 3 ? indices : indices.map((v: number): number => 3 * v);
      const buffers = (): readonly [Float64Array, Float64Array, Float64Array] => [
        new Float64Array(6 * spokes),
        new Float64Array(6 * tree.leftChild.length),
        new Float64Array(9 * spokes),
      ];
      const kept: readonly [Float64Array, Float64Array, Float64Array] = buffers();
      refitRayHierarchyBoxes(tree, rest, offsets, ...kept, stride);
      for (const [i, pose] of poses.entries()) {
        const former: readonly number[] = poses[Math.max(0, i - 1)]!;
        const moved: number[] = Array.from({ length: rest.length / 3 }, (_: unknown, v: number): number =>
          [0, 1, 2].every((k: number): boolean => Object.is(pose[3 * v + k], former[3 * v + k])) ? 0 : 1);
        const whole: readonly [Float64Array, Float64Array, Float64Array] = buffers();
        refitRayHierarchyBoxes(tree, pose, offsets, ...whole, stride);
        assert.equal(refitRayHierarchyBoxes(tree, pose, offsets, ...kept, stride, moved), kept[1]);
        assert.deepStrictEqual(kept, whole, `stride ${stride}, pose ${i}`);
      }
    }
  });

  test("reads the corners of the dirty leaves alone, however large the mesh is", (): void => {
    for (const faces of [64, 128]) {
      const row: number[] = Array.from({ length: faces }, (_: unknown, t: number): number[] =>
        [t, 0, 0, t + 0.5, 0, 0, t, 1, 0]).flat();
      const indices: number[] = Array.from({ length: 3 * faces }, (_: unknown, i: number): number => i);
      const tree: IRayHierarchy = buildRayHierarchy(row, indices);
      const box: Float64Array = refitRayHierarchyBoxes(tree, row, indices);
      let reads: number = 0;
      const pose: number[] = row.map((value: number, k: number): number => (k === 3 * 100 + 2 ? 5 : value));
      const lifted: number[] = new Proxy(pose, {
        get(values: number[], key: string | symbol, receiver: unknown): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(values, key, receiver);
        },
      });
      const moved: Uint8Array = new Uint8Array(3 * faces);
      refitRayHierarchyBoxes(tree, lifted, indices, undefined, box, undefined, 3, moved);
      assert.equal(reads, 0);
      moved[100] = 1;
      refitRayHierarchyBoxes(tree, lifted, indices, undefined, box, undefined, 3, moved);
      // A leaf of the build holds at most four faces.
      assert.ok(reads >= 9 && reads <= 36, `${reads} coordinate reads`);
      reads = 0;
      assert.deepStrictEqual(refitRayHierarchyBoxes(tree, lifted, indices), box);
      assert.equal(reads, 9 * faces);
    }
  });

  test("refits the whole tree where no former boxes are given", (): void => {
    const tree: IRayHierarchy = buildRayHierarchy(ROW, INDICES);
    const moved: Uint8Array = new Uint8Array(24);
    for (const outBox of [undefined, new Float64Array(6 * 3 - 1)])
      assert.deepEqual(
        [...refitRayHierarchyBoxes(tree, ROW, INDICES, undefined, outBox, undefined, 3, moved)],
        [...tree.box],
      );
  });

  test("local repair of a clustered edit matches a full rebuild while reading fewer coordinates", (): void => {
    const faces: number = 128;
    const row: number[] = Array.from({ length: faces }, (_: unknown, t: number): number[] =>
      [t, 0, 0, t + 0.5, 0, 0, t, 1, 0]).flat();
    const indices: number[] = Array.from({ length: 3 * faces }, (_: unknown, i: number): number => i);
    const tree: IRayHierarchy = buildRayHierarchy(row, indices);
    const wholeBox: Float64Array = refitRayHierarchyBoxes(tree, row, indices);
    const movedFlags: Uint8Array = new Uint8Array(3 * faces);
    // Move a contiguous cluster of eight faces and rotate them locally about their own middle.
    const posed: number[] = row.slice();
    for (let t = 40; t < 48; ++t)
      for (let k = 0; k < 3; ++k) {
        const at = 9 * t + 3 * k;
        const x: number = posed[at]! - (t + 0.25);
        const y: number = posed[at + 1]! - 0.5;
        posed[at] = t + 0.25 + x * Math.SQRT1_2 - y * Math.SQRT1_2;
        posed[at + 1] = 0.5 + x * Math.SQRT1_2 + y * Math.SQRT1_2;
      }
    for (let t = 40; t < 48; ++t)
      for (let k = 0; k < 3; ++k) movedFlags[t * 3 + k] = 1;
    let dirtyReads: number = 0;
    let wholeReads: number = 0;
    const count = (box: Float64Array, moved: Uint8Array | undefined, corners?: Float64Array): number => {
      let reads: number = 0;
      const proxy: number[] = new Proxy(posed, {
        get(target: number[], key: string | symbol, receiver: unknown): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      refitRayHierarchyBoxes(tree, proxy, indices, undefined, box, corners, 3, moved);
      return reads;
    };
    // Start from the rest boxes; the dirty repair updates only the moved cluster and its ancestors.
    const dirtyBox: Float64Array = new Float64Array(wholeBox);
    const dirtyCorners: Float64Array = new Float64Array(9 * faces);
    // Seed the dirty buffers with the rest pose so untouched leaves keep their corners.
    refitRayHierarchyBoxes(tree, row, indices, undefined, dirtyBox, dirtyCorners, 3);
    dirtyReads = count(dirtyBox, movedFlags, dirtyCorners);
    const fresh: Float64Array = new Float64Array(6 * tree.leftChild.length);
    const freshCorners: Float64Array = new Float64Array(9 * faces);
    wholeReads = count(fresh, undefined, freshCorners);
    // The full refit reads every corner; the local repair reads only the dirty cluster's leaves.
    assert.deepEqual([...dirtyBox], [...fresh]);
    // Derived dirty-leaf cost: each dirty leaf rescans 9 coordinates per face it owns.
    let dirtyLeafFaces: number = 0;
    for (let node: number = 0; node < tree.leftChild.length; ++node) {
      if (tree.leftChild[node] !== -1) continue;
      const start: number = tree.first[node]!;
      const end: number = start + tree.span[node]!;
      let dirty: boolean = false;
      for (let i: number = start; i < end; ++i) {
        const face: number = tree.order[i]!;
        if (movedFlags[3 * face] === 1) dirty = true;
      }
      if (dirty) dirtyLeafFaces += end - start;
    }
    assert.ok(dirtyLeafFaces > 0 && dirtyLeafFaces < faces);
    assert.equal(dirtyReads, 9 * dirtyLeafFaces, `dirty reads ${dirtyReads} vs derived ${9 * dirtyLeafFaces}`);
    assert.ok(dirtyReads < wholeReads / 4, `dirty ${dirtyReads} vs whole ${wholeReads}`);
    // The dirty repair leaves every fresh posed corner identical to the full refit.
    assert.deepEqual([...dirtyCorners], [...freshCorners], "fresh posed corners");
    // Consumer results of the dirty-refitted tree equal a freshly rebuilt tree under this degrading edit.
    const rebuilt: IRayHierarchy = buildRayHierarchy(posed, indices);
    const dirtyTree: IRayHierarchy = { ...tree, box: dirtyBox, corner: dirtyCorners };
    const dirtyCaster = castRayHierarchy(dirtyTree);
    const rebuiltCaster = castRayHierarchy(rebuilt);
    const restCaster = castRayHierarchy(tree);
    const direction: readonly number[] = [0, 0, -1];
    const offsets: readonly (readonly [number, number])[] = [
      [0.25, 0.5], [0.1, 0.1], [0.4, 0.9], [-0.2, 0.5],
      [0.75, 0.5], [0.5, 1.2], [0.8, 0.2], [0.3, 0.7],
    ];
    let switched: boolean = false;
    for (const t of [0, 7, 39, 40, 43, 47, 48, 100, 127]) {
      for (const [dx, dy] of offsets) {
        const origin: readonly number[] = [t + dx, dy, 2];
        assert.deepEqual(dirtyCaster.nearestHit(origin, direction, 4), rebuiltCaster.nearestHit(origin, direction, 4),
          `nearest ray ${t}+${dx},${dy}`);
        assert.equal(dirtyCaster.blocked(origin, direction, 4), rebuiltCaster.blocked(origin, direction, 4),
          `blocked ray ${t}+${dx},${dy}`);
        if (dirtyCaster.blocked(origin, direction, 4) !== restCaster.blocked(origin, direction, 4))
          switched = true;
      }
    }
    assert.ok(switched, "an off-centre ray changes hit status after the edit");
  });
});
