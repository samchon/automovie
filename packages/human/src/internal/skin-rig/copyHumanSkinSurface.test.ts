import type { IAutoMovieConstructionRealization } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { copyHumanSkinSurface } from "./copyHumanSkinSurface";

describe("copyHumanSkinSurface", (): void => {
  test("rejects absent material coordinates on a retained triangle", (): void => {
    for (const missing of [0, 1, 2]) {
      const coordinates: number[] = [0, 0, 0, 0, 10, 0, 0, 10, 1];
      coordinates[missing] = Infinity;
      assert.throws(() => copyHumanSkinSurface({
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        indices: [0, 1, 2], coordinates, owners: ["skin"],
      }), /material coordinate/u);
    }
  });

  test("compacts unreferenced vertices in original order and remaps every attribute", (): void => {
    // Open3D v0.19.0 TriangleMesh::RemoveUnreferencedVertices order:
    // vertices 0, 2, 4, 6 are unreferenced; surviving vertices 1, 3, 5, 7 keep
    // their ascending source order (0, 1, 2, 3) regardless of index encounter
    // order in `indices`.
    const source: IAutoMovieConstructionRealization.IMesh = {
      positions: [
        9, 9, 9, // 0 unused
        0, 0, 0, // 1 -> 0
        8, 8, 8, // 2 unused
        1, 0, 0, // 3 -> 1
        7, 7, 7, // 4 unused
        0, 1, 0, // 5 -> 2
        6, 6, 6, // 6 unused
        1, 1, 0, // 7 -> 3
      ],
      coordinates: [
        0, -1, 0, // 0 unused
        0, 10, 0.1, // 1 -> 0
        0, 99, 0.2, // 2 unused
        0, 20, 0.3, // 3 -> 1
        1, 88, 0.4, // 4 unused
        1, 30, 0.5, // 5 -> 2
        1, 77, 0.6, // 6 unused
        1, 40, 0.7, // 7 -> 3
      ],
      // First encounter visits 7 before 5 before 3 before 1 to distinguish
      // source-order compaction (Open3D) from first-encounter renumbering.
      indices: [7, 5, 3, 3, 5, 1],
      owners: ["body.a", "body.b"],
    };

    const maps: (Int32Array | null)[] = [];
    const compacted: ReturnType<typeof copyHumanSkinSurface> = copyHumanSkinSurface(source, (map: Int32Array | null): void => {
      maps.push(map);
    });
    assert.deepEqual(maps, [Int32Array.of(-1, 0, -1, 1, -1, 2, -1, 3)]);
    assert.deepEqual(
      compacted.normalizedCoordinates,
      Float64Array.of(0, 0, 0.1, 0, 1, 0.3, 1, 0, 0.5, 1, 1, 0.7),
    );

    assert.deepEqual(compacted.positions, [
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
      1, 1, 0,
    ]);
    assert.deepEqual(compacted.coordinates, [
      0, 10, 0.1,
      0, 20, 0.3,
      1, 30, 0.5,
      1, 40, 0.7,
    ]);
    assert.deepEqual(compacted.indices, [3, 2, 1, 1, 2, 0]);
    assert.deepEqual(compacted.owners, ["body.a", "body.b"]);
    // Every triangle corner keeps its original position and chart row.
    for (let c: number = 0; c < source.indices.length; ++c) {
      const oldV: number = source.indices[c]!;
      const newV: number = compacted.indices[c]!;
      for (let k: number = 0; k < 3; ++k) {
        assert.equal(compacted.positions[3 * newV + k], source.positions[3 * oldV + k]);
        assert.equal(compacted.coordinates[3 * newV + k], source.coordinates[3 * oldV + k]);
      }
    }
  });

  test("preserves distinct coincident seam rows when referenced", (): void => {
    // Vertices 1 and 2 share the exact rest position (1, 0, 0) with different
    // chart coordinates; vertex 0 is trimmed away.
    const source: IAutoMovieConstructionRealization.IMesh = {
      positions: [
        5, 5, 5, // 0 unused
        1, 0, 0, // 1 -> 0 (seam side A)
        1, 0, 0, // 2 -> 1 (seam side B)
        0, 1, 0, // 3 -> 2
        2, 1, 0, // 4 -> 3
      ],
      coordinates: [
        0, 0, 0,
        0, 0.5, -Math.PI,
        0, 0.5, Math.PI,
        0, 1.0, -Math.PI,
        0, 1.0, Math.PI,
      ],
      indices: [1, 3, 4, 2, 4, 3],
      owners: ["seam.tube"],
    };

    const compacted: IAutoMovieConstructionRealization.IMesh =
      copyHumanSkinSurface(source);

    assert.equal(compacted.positions.length, 12);
    assert.deepEqual(compacted.indices, [0, 2, 3, 1, 3, 2]);
    assert.equal(compacted.coordinates[2], -Math.PI);
    assert.equal(compacted.coordinates[5], Math.PI);
  });

  test("returns owned position and index copies when every vertex is referenced", (): void => {
    const source: IAutoMovieConstructionRealization.IMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      coordinates: [0, 0, 0, 0, 0.5, 0, 0, 1, 0],
      indices: [0, 1, 2],
      owners: ["tri"],
    };

    const maps: (Int32Array | null)[] = [];
    const copy: ReturnType<typeof copyHumanSkinSurface> = copyHumanSkinSurface(source, (map: Int32Array | null): void => {
      maps.push(map);
    });
    assert.deepEqual(maps, [null]);
    assert.deepEqual(Array.from(copy.normalizedCoordinates), source.coordinates);

    assert.notEqual(copy.positions, source.positions);
    assert.notEqual(copy.indices, source.indices);
    assert.deepEqual(copy.positions, source.positions);
    assert.deepEqual(copy.indices, source.indices);
    assert.deepEqual(copy.coordinates, source.coordinates);
    assert.deepEqual(copy.owners, source.owners);
  });

  test("normalizes each retained chart without changing its binding stations or phase", (): void => {
    const coordinates: number[] = [
      2, -4, -Math.PI, 0, 0, 0, 2, -1, Math.PI,
      0, 1e-9, -0, 2, 8, 0, 3, 7, 1,
    ];
    for (const trim of [false, true]) {
      const mesh: ReturnType<typeof copyHumanSkinSurface> = copyHumanSkinSurface({
        positions: new Array<number>(trim ? 21 : 18).fill(0),
        coordinates: trim ? [...coordinates, 2, 99, 1] : [...coordinates],
        indices: [5, 4, 3, 2, 1, 0],
        owners: ["short", "unused", "full", "single"],
      });
      assert.deepEqual(mesh.coordinates, coordinates);
      assert.deepEqual(
        mesh.normalizedCoordinates,
        Float64Array.of(
          2, 0, -Math.PI, 0, 0, 0, 2, 0.25, Math.PI,
          0, 0, -0, 2, 1, 0, 3, 0, 1,
        ),
      );
      // A trimmed row at station 99 must not widen its owner's span, and an
      // owner that keeps one station has no span.
      assert.equal(mesh.normalize(2, 2), 0.5);
      for (const station of [-70, 7, 99]) assert.equal(mesh.normalize(3, station), 0);
    }
  });

  test("refuses a triangle referencing a missing vertex index", (): void => {
    const source: IAutoMovieConstructionRealization.IMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      coordinates: [0, 0, 0, 0, 0.5, 0, 0, 1, 0],
      indices: [0, 1, 5],
      owners: ["broken"],
    };

    assert.throws(
      (): IAutoMovieConstructionRealization.IMesh => copyHumanSkinSurface(source),
      /missing vertex 5/u,
    );
  });
});
