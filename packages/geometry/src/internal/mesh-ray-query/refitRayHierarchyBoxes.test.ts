import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { refitRayHierarchyBoxes } from "./refitRayHierarchyBoxes";

// Eight triangles in a row along x: triangle t spans (t,0,0), (t+0.5,0,0),
// (t,1,0). The median split along x puts 0..3 and 4..7 in two leaves.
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
});
