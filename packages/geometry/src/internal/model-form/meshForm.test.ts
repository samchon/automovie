import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { meshForm } from "./meshForm";

function drawing(positions: number[], indices: number[] | null): IAutoMovieMesh {
  return { positions, indices, normals: null, uvs: null, skin: null };
}

describe("meshForm drawing checks", () => {
  it("reads separated corners only for reach and triangle area", () => {
    for (const indices of [null, [0, 1, 2]]) {
      let reads: number = 0;
      const positions: number[] = new Proxy([0, 0, 0, 1, 0, 0, 0, 1, 0], {
        get(array, key): unknown {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(array, key);
        },
      });
      const mesh: IAutoMovieMesh = drawing(positions, indices);
      const { geometry } = meshForm({ type: "mesh", mesh });
      assert.ok(geometry.type === "mesh");
      assert.equal(geometry.mesh, mesh);
      assert.ok(reads <= 2 * positions.length, String(reads));
    }
  });

  it("keeps exactly the faces whose integer determinant is not zero", () => {
    const n: number = 2 ** 30;
    // Corners from the first one. Each determinant lies far below the rounding of its products.
    const faces: (readonly [number, number, number, number])[] = [];
    for (let i: number = 0; i < 16; ++i) {
      const m: number = n - 3 * i;
      faces.push([m, m + 1, m - 1, m], [m - 1, m, m, m + 1], [m, m + 1, 2 * m, 2 * m + 2]);
    }
    const exact = faces.map(([a, b, c, d]) => BigInt(a) * BigInt(d) - BigInt(b) * BigInt(c));
    assert.deepEqual(new Set(exact), new Set([1n, -1n, 0n]));
    // The products alone round to the same number for some face that has an area.
    assert.ok(faces.some(([a, b, c, d], i) => a * d - b * c === 0 && exact[i] !== 0n));
    const zeros: number[] = exact.flatMap((value, i) => value === 0n ? [i] : []);
    for (const scale of [2 ** -340, 1, 2 ** 200])
      for (const [u, v] of [[0, 1], [1, 2], [2, 0]] as const) {
        const positions: number[] = faces.flatMap(([a, b, c, d]) => {
          const corners: number[] = new Array<number>(9).fill(0);
          corners[3 + u] = a * scale;
          corners[3 + v] = b * scale;
          corners[6 + u] = c * scale;
          corners[6 + v] = d * scale;
          return corners;
        });
        const notes: string[] = [];
        const { geometry } = meshForm({ type: "mesh", mesh: drawing(positions, null) }, undefined,
          (_, reason): void => { notes.push(reason); });
        assert.deepEqual(notes, zeros.map((i) => `Triangle ${i} is degenerate, so it is skipped`));
        assert.ok(geometry.type === "mesh");
        assert.deepEqual([...geometry.mesh.indices!],
          faces.flatMap((_, i) => zeros.includes(i) ? [] : [3 * i, 3 * i + 1, 3 * i + 2]));
      }
  });

  it("preserves original ordinals when two corners weld through an unused point", () => {
    const mesh: IAutoMovieMesh = drawing(
      [0, 0, 0, -9e-13, 0, 0, 9e-13, 0, 0, 0, 1, 0, 1, 0, 0],
      [0, 3, 4, 0, 3, 6, 1, 2, 3, 4, 4, 0],
    );
    const notes: string[] = [];
    const { geometry } = meshForm({ type: "mesh", mesh }, undefined,
      (_, reason): void => { notes.push(reason); });
    assert.ok(geometry.type === "mesh");
    assert.deepEqual(geometry.mesh.indices, Uint32Array.of(0, 3, 4));
    assert.deepEqual(notes, [
      "Triangle 1 has an index outside the mesh, so it is skipped",
      "Triangle 3 is degenerate, so it is skipped",
      "Triangle 2 is degenerate, so it is skipped",
    ]);
  });

  it("retains physical source and signed volume refusals for drawings", () => {
    const mesh: IAutoMovieMesh = drawing([0, 0, 0, 1, 0, 0, 0, 1, 0], null);
    mesh.physicalVertices = { sources: [], vertices: [] };
    assert.throws(() => meshForm({ type: "mesh", mesh }), /physicalVertices/);
    const huge: IAutoMovieMesh = drawing([1e120, 0, 0, 0, 1e120, 0, 0, 0, 1e120], null);
    assert.throws(() => meshForm({ type: "mesh", mesh: huge }), /volume overflows/);
  });
});
