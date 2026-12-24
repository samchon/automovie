import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { normalsOf } from "./normalsOf";

// Two triangles folded 90 degrees along the shared edge (0,0,0)-(1,0,0): one in z = 0 facing +z, one in y = 0 facing -y.
const POSITIONS: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const INDICES: number[] = [0, 1, 2, 3, 4, 5];

describe("normalsOf", () => {
  test("normalizes the area-weighted face normals at each vertex", () => {
    const normals: number[] = normalsOf(POSITIONS, INDICES, []);
    assert.deepEqual(normals.slice(0, 3), [0, 0, 1]);
    assert.deepEqual(normals.slice(9, 12), [0, -1, 0]);
  });

  test("pools the normals of a declared seam group", () => {
    const normals: number[] = normalsOf(POSITIONS, INDICES, [[0, 3], [1, 4]]);
    const h: number = Math.SQRT1_2;
    for (const vertex of [0, 1, 3, 4]) {
      const [x, y, z] = normals.slice(3 * vertex, 3 * vertex + 3);
      assert.ok(Math.abs(x!) <= 1e-16 && Math.abs(y! + h) <= 1e-15 && Math.abs(z! - h) <= 1e-15);
    }
    assert.deepEqual(normals.slice(6, 9), [0, 0, 1]);
  });

  test("weights by area, so a larger face dominates a shared vertex", () => {
    // Faces of twice-areas 1 (+z) and 3 (-y) at vertex 0 sum to (0, -3, 1).
    const normals: number[] = normalsOf([0, 0, 0, 1, 0, 0, 0, 1, 0, 3, 0, 0, 0, 0, 1], [0, 1, 2, 0, 3, 4], []);
    const length: number = Math.hypot(3, 1);
    assert.ok(Math.abs(normals[1]! + 3 / length) <= 1e-15 && Math.abs(normals[2]! - 1 / length) <= 1e-15);
  });

  test("computes unit outward normals on a 20,000-triangle closed torus", () => {
    const uSteps: number = 100;
    const vSteps: number = 100;
    const positions: number[] = new Array<number>(uSteps * vSteps * 3);
    for (let i: number = 0; i < uSteps; ++i) {
      const u: number = (2 * Math.PI * i) / uSteps;
      const cu: number = Math.cos(u);
      const su: number = Math.sin(u);
      for (let j: number = 0; j < vSteps; ++j) {
        const v: number = (2 * Math.PI * j) / vSteps;
        const r: number = 2 + 0.5 * Math.cos(v);
        const at: number = (i * vSteps + j) * 3;
        positions[at] = r * cu;
        positions[at + 1] = r * su;
        positions[at + 2] = 0.5 * Math.sin(v);
      }
    }
    const indices: number[] = new Array<number>(uSteps * vSteps * 6);
    let w: number = 0;
    for (let i: number = 0; i < uSteps; ++i) {
      const iNext: number = (i + 1) % uSteps;
      for (let j: number = 0; j < vSteps; ++j) {
        const jNext: number = (j + 1) % vSteps;
        const a: number = i * vSteps + j;
        const b: number = iNext * vSteps + j;
        const c: number = iNext * vSteps + jNext;
        const d: number = i * vSteps + jNext;
        indices[w++] = a;
        indices[w++] = b;
        indices[w++] = c;
        indices[w++] = a;
        indices[w++] = c;
        indices[w++] = d;
      }
    }
    const normals: number[] = normalsOf(positions, indices, []);
    assert.equal(normals.length, positions.length);
    // The faces about a vertex reach one step along each circle, so they turn no farther than that from its normal.
    const turned: number = Math.cos((2 * Math.PI) / uSteps) * Math.cos((2 * Math.PI) / vSteps);
    for (let i: number = 0; i < normals.length; i += 3) {
      const [nx, ny, nz] = normals.slice(i, i + 3) as [number, number, number];
      assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) <= 1e-12);
      const u: number = (2 * Math.PI * Math.floor(i / 3 / vSteps)) / uSteps;
      const v: number = (2 * Math.PI * ((i / 3) % vSteps)) / vSteps;
      const outward: number = Math.cos(v) * (nx * Math.cos(u) + ny * Math.sin(u)) + nz * Math.sin(v);
      assert.ok(outward >= turned, `vertex ${i / 3} points outward by ${outward}`);
    }
  });
});
