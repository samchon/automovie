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
});
