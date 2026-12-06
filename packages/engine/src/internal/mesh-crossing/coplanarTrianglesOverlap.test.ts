import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { coplanarTrianglesOverlap } from "./coplanarTrianglesOverlap";

const FLOOR: number[][] = [
  [0, 0, 0],
  [4, 0, 0],
  [0, 0, 4],
];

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

  test("never counts a degenerate first triangle", () => {
    const line: number[][] = [
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
    ];
    assert.equal(coplanarTrianglesOverlap(line, FLOOR), false);
  });
});
