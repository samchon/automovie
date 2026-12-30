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
