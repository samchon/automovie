import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFitSubdivisionDomain, IAutoMovieSubdivisionCage } from "@automovie/interface";

import { limitSubdivisionLevel } from "../subdivision-ring/limitSubdivisionLevel";
import { fitSubdivisionDomain } from "./fitSubdivisionDomain";

const SQUARE: IAutoMovieSubdivisionCage = { positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], faces: [[0, 1, 2, 3]] };

const anchored: IAutoMovieFitSubdivisionDomain.IProps = {
  cage: SQUARE,
  refinements: 2,
  controlPositions: SQUARE.positions,
  anchors: [true, true, true, true],
  limitTargets: [null, null, null, null],
  regionFaces: new Set([0]),
};

describe("fitSubdivisionDomain", () => {
  test("keeps fully anchored controls and refines the domain as often as asked", () => {
    for (const refinements of [1, 2, 3]) {
      const result: IAutoMovieFitSubdivisionDomain.IResult = fitSubdivisionDomain({ ...anchored, refinements });
      assert.equal(result.coarseControls.length, 12);
      result.coarseControls.forEach((value: number, i: number): void => assert.ok(Math.abs(value - SQUARE.positions[i]!) <= 1e-12, `${i}: ${value}`));
      assert.equal(result.level.topology.faceOffsets.length, 4 ** refinements + 1);
      assert.ok(result.maximumEqualityError <= 1e-12);
    }
    assert.throws(() => fitSubdivisionDomain({ ...anchored, refinements: 0 }), /at least one refinement/);
  });

  test("fits a free boundary corner's crease limit to its target and keeps the anchors", () => {
    const result: IAutoMovieFitSubdivisionDomain.IResult = fitSubdivisionDomain({
      ...anchored,
      anchors: [false, true, true, true],
      limitTargets: [[0.25, 0.25, 0], null, null, null],
    });
    result.coarseControls.slice(3).forEach((value: number, i: number): void => assert.ok(Math.abs(value - SQUARE.positions[3 + i]!) <= 1e-9, `${i}: ${value}`));
    // A boundary corner is a crease vertex: its limit on the fitted fine level is
    // the cubic B-spline point (a + 4 p + b) / 6 of its two boundary neighbours.
    const { edgeVertices } = result.level.topology;
    const neighbours: number[] = [];
    for (let e: number = 0; 2 * e < edgeVertices.length; ++e)
      if (edgeVertices[2 * e] === 0 || edgeVertices[2 * e + 1] === 0) neighbours.push(edgeVertices[2 * e]! + edgeVertices[2 * e + 1]!);
    assert.equal(neighbours.length, 2);
    const p: readonly number[] = result.level.positions;
    const limit: number[] = [0, 1, 2].map((axis: number): number => (p[3 * neighbours[0]! + axis]! + 4 * p[axis]! + p[3 * neighbours[1]! + axis]!) / 6);
    assert.ok(Math.hypot(limit[0]! - 0.25, limit[1]! - 0.25, limit[2]!) <= 1e-9, limit.join());
    assert.ok(result.maximumEqualityError <= 1e-9);
  });

  test("gives the closest fit with its error where constraints contradict each other", () => {
    // Every control is held, and the limit of the first one is asked elsewhere.
    // The limit of a held square's corner is (1/6, 1/6, 0), so the target is
    // 7/6 away on each axis, and least squares leave a part of it at each row.
    const result: IAutoMovieFitSubdivisionDomain.IResult = fitSubdivisionDomain({
      ...anchored,
      limitTargets: [[-1, -1, 0], null, null, null],
      regionFaces: new Set(),
    });
    assert.equal(result.level.topology.faceOffsets.length, 17);
    assert.equal(result.converged, false);
    assert.ok(result.maximumEqualityError > 0.1 && result.maximumEqualityError < 7 / 6, String(result.maximumEqualityError));
    assert.ok(result.level.positions.every(Number.isFinite));
  });

  test("fits targets on creases of any sharpness", () => {
    // A 3 x 3 vertex grid with one crease through its interior vertex 4.
    const grid: IAutoMovieSubdivisionCage = {
      positions: Array.from({ length: 9 }, (_, i: number): number[] => [i % 3, Math.floor(i / 3), 0]).flat(),
      faces: [
        [0, 1, 4, 3],
        [1, 2, 5, 4],
        [3, 4, 7, 6],
        [4, 5, 8, 7],
      ],
    };
    const target: [number, number, number] = [1.1, 0.95, 0.2];
    for (const sharpness of [0.5, 1, 2.5, Infinity])
      for (const ends of [[[1, 4]], [[1, 4], [4, 7]], [[1, 4], [4, 7], [4, 5]]]) {
        // Three edges that stay sharp pin the limit to the control itself.
        const result: IAutoMovieFitSubdivisionDomain.IResult = fitSubdivisionDomain({
          cage: { ...grid, creases: ends.map(([from, to]) => ({ from: from!, to: to!, sharpness })) },
          refinements: 2,
          controlPositions: grid.positions,
          anchors: Array.from({ length: 9 }, (_, i: number): boolean => i !== 4),
          limitTargets: Array.from({ length: 9 }, (_, i: number) => (i === 4 ? target : null)),
          regionFaces: new Set([0, 1, 2, 3]),
        });
        const limit: readonly number[] = limitSubdivisionLevel(result.level).positions.slice(12, 15);
        assert.ok(
          Math.hypot(...limit.map((x: number, axis: number): number => x - target[axis]!)) <= 1e-9,
          `${sharpness} ${ends.length}: ${limit}`,
        );
      }
  });

  test("refuses mismatched controls and constraints and a foreign face", () => {
    assert.throws(() => fitSubdivisionDomain({ ...anchored, controlPositions: [0, 0, 0] }), /source vertex triples/);
    assert.throws(() => fitSubdivisionDomain({ ...anchored, limitTargets: [null] }), /match the source vertex count/);
    assert.throws(() => fitSubdivisionDomain({ ...anchored, anchors: [true] }), /match the source vertex count/);
    assert.throws(() => fitSubdivisionDomain({ ...anchored, regionFaces: new Set([1]) }), /face is out of range/);
  });
});
