import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { windingShell } from "../test/model/windingShell";
import type { IPlacedContactPart } from "./IPlacedContactPart";
import { surveyed } from "./surveyed";

const mesh = (positions: number[], indices: number[] | null): IAutoMovieMesh => ({ positions, normals: null, uvs: null, indices, skin: null });

describe("surveyed", () => {
  test("records the box, each triangle's centroid and area and their sum", () => {
    // Two triangles: the unit right triangle in z = 0 and one of area 2 in x = 0.
    const part: IPlacedContactPart = surveyed("p", "part", mesh([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 2, 0], [0, 1, 2, 0, 4, 3]));
    assert.equal(part.id, "p");
    assert.deepEqual([part.low, part.high], [
      [0, 0, 0],
      [1, 2, 2],
    ]);
    assert.deepEqual(part.centroids, [
      [1 / 3, 1 / 3, 0],
      [0, 2 / 3, 2 / 3],
    ]);
    assert.deepEqual(part.areas, [0.5, 2]);
    assert.equal(part.area, 2.5);
    assert.equal(part.winding([5, 5, 5]).inside, false);
  });

  test("prepares a closed shell once without copying its coordinates for winding moments", () => {
    const first = (unbalanced: boolean): number => {
      const { mesh, reads } = windingShell(unbalanced);
      const part = surveyed("p", "boxes", mesh);
      const before = reads();
      assert.deepEqual(part.winding([0.25, 0.625, 0]), { surface: true, inside: false });
      const prepared = reads();
      assert.ok(prepared > before);
      if (!unbalanced) {
        assert.ok(part.winding([0.5, 0.5, 0.5]).inside);
        assert.ok(!part.winding([2, 0.5, 0.5]).inside);
      }
      assert.equal(reads(), prepared);
      return prepared - before;
    };
    assert.equal(first(true) - first(false), 3 * 8 * 3);
  });

  test("refuses a mesh without triangles by its label", () => {
    assert.throws(() => surveyed("p", "lid part", mesh([], [])), /lid part has no triangle/);
  });
});
