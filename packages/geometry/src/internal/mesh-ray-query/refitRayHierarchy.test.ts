import * as AutoMovieGeometrySpatialSearchOperations from "../../operations/AutoMovieGeometrySpatialSearchOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareRayRefitTopology } from "./prepareRayRefitTopology";
import { refitRayHierarchy } from "./refitRayHierarchy";

const buildRayHierarchy = AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy;
type IRayHierarchy = AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;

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
    const refit: IRayHierarchy = refitRayHierarchy(
      prepareRayRefitTopology(tree, ROW.length / 3, INDICES),
      moved,
    );
    assert.equal(refit.leftChild, tree.leftChild);
    assert.equal(refit.rightChild, tree.rightChild);
    assert.equal(refit.first, tree.first);
    assert.equal(refit.span, tree.span);
    assert.equal(refit.order, tree.order);
    assert.notEqual(refit.box, tree.box);
  });

  test("reproduces the initial bounds and corners at the initial positions", (): void => {
    const tree: IRayHierarchy = buildRayHierarchy(ROW, INDICES);
    const refit: IRayHierarchy = refitRayHierarchy(
      prepareRayRefitTopology(tree, ROW.length / 3, INDICES),
      ROW,
    );
    assert.deepEqual([...refit.box], [...tree.box]);
    assert.deepEqual([...refit.corner], [...tree.corner]);
  });

  test("rescans leaves and merges parents over moved corners", (): void => {
    const tree: IRayHierarchy = buildRayHierarchy(ROW, INDICES);
    assert.deepEqual([...tree.leftChild], [1, -1, -1]);
    const moved: number[] = ROW.map((value: number, i: number): number =>
      i % 3 === 0 ? value + 10 : value,
    );
    // Lift the third corner of triangle 7 to z = 3.
    moved[3 * 23 + 2] = 3;
    const refit: IRayHierarchy = refitRayHierarchy(
      prepareRayRefitTopology(tree, ROW.length / 3, INDICES),
      moved,
    );
    assert.deepEqual(
      [...refit.box],
      [
        10, 0, 0, 17.5, 1, 3,
        10, 0, 0, 13.5, 1, 0,
        14, 0, 0, 17.5, 1, 3,
      ],
    );
    const at: number = [...refit.order].indexOf(7);
    const triangle: number = refit.order[at]!;
    const corners: number[] = [];
    for (let i: number = 0; i < 3; ++i) {
      const start: number = 3 * refit.indices![3 * triangle + i]!;
      corners.push(...refit.corner.subarray(start, start + 3));
    }
    assert.deepEqual(corners, [17, 0, 0, 17.5, 0, 0, 17, 1, 3]);
  });

  test("leaves an empty hierarchy empty", (): void => {
    const tree: IRayHierarchy = buildRayHierarchy([], []);
    const refit: IRayHierarchy = refitRayHierarchy(prepareRayRefitTopology(tree, 0, []), []);
    assert.equal(refit.box.length, 0);
    assert.equal(refit.corner.length, 0);
  });
});
