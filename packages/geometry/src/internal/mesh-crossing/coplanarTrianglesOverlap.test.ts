import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as coplanarTrianglesOverlapModule from "./coplanarTrianglesOverlap";
import { placedCoordinateRounding } from "./placedCoordinateRounding";

const FLOOR: number[][] = [
  [0, 0, 0],
  [4, 0, 0],
  [0, 0, 4],
];

function coplanarTrianglesOverlap(first: number[][], second: number[][]): boolean {
  const reach: number = Math.max(...[...first, ...second].flat().map(Math.abs));
  return coplanarTrianglesOverlapModule.coplanarTrianglesOverlap(first, second, placedCoordinateRounding(reach));
}

describe("coplanarTrianglesOverlap", () => {
  test("detects partial overlap by crossing edges and containment by a corner", () => {
    const shifted: number[][] = [
      [1, 0, 1],
      [5, 0, 1],
      [1, 0, 5],
    ];
    assert.equal(coplanarTrianglesOverlap(FLOOR, shifted), true);
    const inner: number[][] = [
      [0.5, 0, 0.5],
      [1, 0, 0.5],
      [0.5, 0, 1],
    ];
    assert.equal(coplanarTrianglesOverlap(FLOOR, inner), true);
    assert.equal(coplanarTrianglesOverlap(inner, FLOOR), true);
  });

  test("refuses a shared edge, a separate triangle in the plane and one off the plane", () => {
    const mirror: number[][] = [
      [4, 0, 0],
      [0, 0, 4],
      [4, 0, 4],
    ];
    assert.equal(coplanarTrianglesOverlap(FLOOR, mirror), false);
    const apart: number[][] = [
      [10, 0, 10],
      [11, 0, 10],
      [10, 0, 11],
    ];
    assert.equal(coplanarTrianglesOverlap(FLOOR, apart), false);
    const lifted: number[][] = [
      [0.5, 1e-6, 0.5],
      [1, 1e-6, 0.5],
      [0.5, 1e-6, 1],
    ];
    assert.equal(coplanarTrianglesOverlap(FLOOR, lifted), false);
  });

  test("answers alike for a figure of any size, turned and moved", () => {
    // A turn about the axis (1, 2, 2) / 3 by the angle whose cosine is 0.6.
    const axis: number[] = [1 / 3, 2 / 3, 2 / 3];
    const placed = (size: number, u: number, v: number, w: number): number[] => {
      const p: number[] = [u, w, v];
      const along: number = axis.reduce((sum, a, i) => sum + a * p[i]!, 0);
      return p.map((value, i) => {
        const j: number = (i + 1) % 3;
        const k: number = (i + 2) % 3;
        const across: number = axis[j]! * p[k]! - axis[k]! * p[j]!;
        return size * (0.6 * value + 0.8 * across + 0.4 * along * axis[i]! + 7.3);
      });
    };
    for (const size of [1e-6, 1, 1e6]) {
      const floor: number[][] = [[0, 0], [4, 0], [0, 4]].map(([u, v]) => placed(size, u!, v!, 0));
      const at = (w: number, shift: number): number[][] =>
        [[1, 1], [5, 1], [1, 5]].map(([u, v]) => placed(size, u! + shift, v!, w));
      assert.equal(coplanarTrianglesOverlap(floor, at(0, 0)), true, `${size}`);
      assert.equal(coplanarTrianglesOverlap(floor, at(1e-9, 0)), false, `${size} lifted`);
      assert.equal(coplanarTrianglesOverlap(floor, at(0, 3)), false, `${size} apart`);
    }
  });

  test("keeps apart two slivers whose planes are uncertain but whose heights differ", () => {
    const along: number[][] = [[-1, 0, 0], [1, 0, 0], [0, 0, 1e-15]];
    const across: number[][] = [[0, 0.1, -1], [0, 0.1, 1], [1e-15, 0.1, 0]];
    assert.equal(coplanarTrianglesOverlap(along, across), false);
  });

  test("never counts a degenerate first triangle", () => {
    const line: number[][] = [
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
    ];
    assert.equal(coplanarTrianglesOverlap(line, FLOOR), false);
  });
});
