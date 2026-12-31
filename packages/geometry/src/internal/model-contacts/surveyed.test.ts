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
    const first = (unbalanced: boolean): { readonly reads: number; readonly floats: number } => {
      const { mesh, reads } = windingShell(unbalanced);
      const part = surveyed("p", "boxes", mesh);
      const before = reads();
      const OriginalFloat64 = globalThis.Float64Array;
      let floats: number = 0;
      globalThis.Float64Array = new Proxy(OriginalFloat64, {
        construct(target, args, newTarget) {
          const built = Reflect.construct(target, args, newTarget) as Float64Array;
          floats += built.length;
          return built;
        },
      });
      try {
        assert.deepEqual(part.winding([0.25, 0.625, 0]), { surface: true, inside: false });
      } finally {
        globalThis.Float64Array = OriginalFloat64;
      }
      const prepared = reads();
      assert.ok(prepared > before);
      if (!unbalanced) {
        assert.ok(part.winding([0.5, 0.5, 0.5]).inside);
        assert.ok(!part.winding([2, 0.5, 0.5]).inside);
      }
      assert.equal(reads(), prepared);
      return { reads: prepared - before, floats };
    };
    const open = first(true);
    const closed = first(false);
    // Both shells read mesh.positions once during preparation; only the open shell allocates FWN moment/position buffers.
    assert.equal(open.reads, closed.reads);
    assert.ok(open.floats - closed.floats >= 2 * 3 * 24, `open=${open.floats}, closed=${closed.floats}`);
  });

  test("defers gap surface preparation until .surface is accessed and caches it", () => {
    let reads: number = 0;
    const m: IAutoMovieMesh = mesh([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 2, 0], [0, 1, 2, 0, 4, 3]);
    Object.defineProperty(m.positions, 0, {
      get(): number {
        ++reads;
        return 0;
      },
    });
    const part: IPlacedContactPart = surveyed("p", "part", m);
    // 1 bounds read + 2 incident triangles in survey = 3 reads (0 gap-surface reads).
    assert.equal(reads, 3);
    const first = part.surface;
    // Accessing .surface builds the gap hierarchy once (+2 reads for vertex 0 in 2 triangles).
    assert.equal(reads, 5);
    assert.strictEqual(part.surface, first);
    assert.equal(reads, 5);
  });

  test("refuses a mesh without triangles by its label", () => {
    assert.throws(() => surveyed("p", "lid part", mesh([], [])), /lid part has no triangle/);
  });
});
