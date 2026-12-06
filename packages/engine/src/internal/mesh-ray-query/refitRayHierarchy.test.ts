import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { refitRayHierarchy } from "./refitRayHierarchy";

// Eight triangles in a row along x: triangle t spans (t,0,0), (t+0.5,0,0),
// (t,1,0). The median split along x puts 0..3 and 4..7 in two leaves.
const ROW: number[] = Array.from({ length: 8 }, (_: unknown, t: number): number[] => [
  t, 0, 0,
  t + 0.5, 0, 0,
  t, 1, 0,
]).flat();
const INDICES: number[] = Array.from({ length: 24 }, (_: unknown, i: number): number => i);

describe("refitRayHierarchy", (): void => {
  test("keeps the topology arrays of the initial build", (): void => {
    const tree: IRayHierarchy = buildRayHierarchy(ROW, INDICES);
    const moved: number[] = ROW.map((value: number, i: number): number =>
      i % 3 === 2 ? value + 1 : value,
    );
    const refit: IRayHierarchy = refitRayHierarchy(tree, moved, INDICES);
    assert.equal(refit.leftChild, tree.leftChild);
    assert.equal(refit.rightChild, tree.rightChild);
    assert.equal(refit.first, tree.first);
    assert.equal(refit.span, tree.span);
    assert.equal(refit.order, tree.order);
    assert.notEqual(refit.box, tree.box);
  });

  test("reproduces the initial bounds and edges at the initial positions", (): void => {
    const tree: IRayHierarchy = buildRayHierarchy(ROW, INDICES);
    const refit: IRayHierarchy = refitRayHierarchy(tree, ROW, INDICES);
    assert.deepEqual([...refit.box], [...tree.box]);
    assert.deepEqual([...refit.edge], [...tree.edge]);
  });

  test("rescans leaves and merges parents over moved corners", (): void => {
    const tree: IRayHierarchy = buildRayHierarchy(ROW, INDICES);
    assert.deepEqual([...tree.leftChild], [1, -1, -1]);
    const moved: number[] = ROW.map((value: number, i: number): number =>
      i % 3 === 0 ? value + 10 : value,
    );
    // Lift the third corner of triangle 7 to z = 3.
    moved[3 * 23 + 2] = 3;
    const refit: IRayHierarchy = refitRayHierarchy(tree, moved, INDICES);
    assert.deepEqual(
      [...refit.box],
      [
        10, 0, 0, 17.5, 1, 3,
        10, 0, 0, 13.5, 1, 0,
        14, 0, 0, 17.5, 1, 3,
      ],
    );
    const at: number = [...refit.order].indexOf(7);
    assert.deepEqual([...refit.edge.subarray(9 * at, 9 * at + 9)], [17, 0, 0, 0.5, 0, 0, 0, 1, 3]);
  });

  test("leaves an empty hierarchy empty", (): void => {
    const tree: IRayHierarchy = buildRayHierarchy([], []);
    const refit: IRayHierarchy = refitRayHierarchy(tree, [], []);
    assert.equal(refit.box.length, 0);
    assert.equal(refit.edge.length, 0);
  });
});
