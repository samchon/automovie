import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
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
});
