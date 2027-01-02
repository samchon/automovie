import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectMetaballMesh } from "./inspectMetaballMesh";

describe("inspectMetaballMesh", () => {
  test("welds each indexed corner once for both topology and piece inspection", (): void => {
    for (const count of [1, 4, 8]) {
      const positions: number[] = [];
      const indices: number[] = [];
      for (let i: number = 0; i < count; ++i) {
        const x: number = 2 * i;
        positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0, x, 0, 1);
        for (const index of [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3])
          indices.push(4 * i + index);
      }
      let reads: number = 0;
      const mesh: IAutoMovieMesh = {
        get positions(): number[] {
          ++reads;
          return positions;
        },
        indices, normals: null, uvs: null, skin: null,
      };
      assert.equal(inspectMetaballMesh(mesh), null);
      // Three coordinate reads per corner and a fixed set of buffer reads
      // for admission, volume, physical vertices, hierarchy and contact.
      assert.ok(reads <= 3 * indices.length + 12);
    }
  });

  test("refuses each topology gate separately and calls onSimple only for eligible successes", (): void => {
    const validPositions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
    const validIndices: number[] = [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3];
    const mesh = (positions: number[], indices: number[]): IAutoMovieMesh => ({
      positions, indices, normals: null, uvs: null, skin: null,
    });
    let simple: number = 0;
    assert.equal(inspectMetaballMesh(mesh(validPositions, validIndices), () => ++simple), null);
    assert.equal(simple, 1);

    // Collapsed or open incidence: one face missing leaves an open edge.
    simple = 0;
    assert.equal(inspectMetaballMesh(mesh(validPositions, validIndices.slice(0, 9)), () => ++simple),
      "Welding collapses a face or breaks two-face edge incidence.");
    assert.equal(simple, 0);

    // Nonpositive volume: every face wound inward.
    simple = 0;
    assert.equal(inspectMetaballMesh(mesh(validPositions, [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0]), () => ++simple),
      "The enclosed volume is not positive and representable.");
    assert.equal(simple, 0);
    // Unrepresentable volume: the same closed tetrahedron scaled until its volume overflows.
    simple = 0;
    const huge: number[] = validPositions.map((value) => value * 1e200);
    assert.equal(inspectMetaballMesh(mesh(huge, validIndices), () => ++simple),
      "The enclosed volume is not positive and representable.");
    assert.equal(simple, 0);
    // Combined fault: an open tetrahedron retaining only the non-origin face also overflows,
    // but incidence is refused first.
    simple = 0;
    assert.equal(inspectMetaballMesh(mesh(huge, [1, 2, 3]), () => ++simple),
      "Welding collapses a face or breaks two-face edge incidence.");
    assert.equal(simple, 0);
    // A welded but ineligible mesh succeeds without calling onSimple.
    const duplicatePositions: number[] = [...validPositions, 0, 0, 0];
    const duplicateIndices: number[] = [4, 2, 1, 0, 1, 3, 1, 2, 3, 2, 4, 3];
    simple = 0;
    assert.equal(inspectMetaballMesh(mesh(duplicatePositions, duplicateIndices), () => ++simple), null);
    assert.equal(simple, 0);
    // Unrelated exceptions are not converted into mesh refusals.
    assert.throws(() => inspectMetaballMesh({
      get positions(): number[] {
        throw new Error("unrelated reader failure");
      },
      indices: validIndices, normals: null, uvs: null, skin: null,
    }), /unrelated reader failure/);

    // Split fan or inconsistent winding: one face wound against its neighbours keeps positive volume.
    simple = 0;
    assert.equal(inspectMetaballMesh(mesh(validPositions, [0, 1, 2, 0, 1, 3, 1, 2, 3, 2, 0, 3]), () => ++simple),
      "A connected piece has a split vertex fan or inconsistent winding.");
    assert.equal(simple, 0);

    // Strict self-crossing with valid incidence and positive volume: two overlapping sound tetrahedra.
    const shifted: number[] = [0.2, 0.2, 0.2, 1.2, 0.2, 0.2, 0.2, 1.2, 0.2, 0.2, 0.2, 1.2];
    const crossed: number[] = [...validIndices, ...validIndices.map((index) => index + 4)];
    simple = 0;
    assert.equal(inspectMetaballMesh(mesh([...validPositions, ...shifted], crossed), () => ++simple),
      "The extracted surface crosses itself.");
    assert.equal(simple, 0);
  });
});
