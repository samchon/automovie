import type { IAutoMovieConstructionRealization } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { smoothSkinNormals } from "./smoothSkinNormals";
import { trimHumanSkin } from "./trimHumanSkin";

describe("trimHumanSkin", (): void => {
  test.each([32, 64])("materializing %i triangles reads each retained chart and position once", (n) => {
    const reads = [0, 0, 0];
    const count = (values: number[], group: number): number[] => new Proxy(values, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[group]!;
        return Reflect.get(target, key);
      },
    });
    const positions = Array.from({ length: 3 * (n + 3) }, (_, i) => i);
    const coordinates = positions.map((v) => v % 3 ? v : 0);
    const indices = Array.from({ length: n }, (_, i) => [1, i + 2, i + 3]).flat();
    const mesh = trimHumanSkin({
      positions: count(positions, 0), coordinates: count(coordinates, 1),
      indices: count(indices, 2), owners: ["skin"],
    });
    assert.deepEqual(mesh.positions, positions.slice(3));
    assert.deepEqual(mesh.coordinates, coordinates.slice(3));
    assert.deepEqual(mesh.indices, indices.map((i) => i - 1));
    // One corner pass for membership and one for the final index remap.
    assert.deepEqual(reads, [3 * (n + 2), 3 * (n + 2), 6 * n]);
  });

  test("rejects a retained vertex whose material owner is not listed", (): void => {
    for (const owner of [-1, 0.5, 1])
      assert.throws(() => trimHumanSkin({
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        indices: [0, 1, 2],
        coordinates: [owner, 0, 0, 0, 10, 0, 0, 10, 1],
        owners: ["skin"],
      }), /material coordinate/u);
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
    const compacted: ReturnType<typeof trimHumanSkin> = trimHumanSkin(source, (map: Int32Array | null): void => {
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
      trimHumanSkin(source);

    assert.equal(compacted.positions.length, 12);
    assert.deepEqual(compacted.indices, [0, 2, 3, 1, 3, 2]);
    assert.equal(compacted.coordinates[2], -Math.PI);
    assert.equal(compacted.coordinates[5], Math.PI);
    const normals = smoothSkinNormals(compacted.positions, compacted.indices);
    assert.equal(normals[2], -1);
    assert.equal(normals[5], 1);
    // Moving one side of the seam must leave the other triangle unchanged.
    compacted.positions[2] = 1;
    const moved = smoothSkinNormals(compacted.positions, compacted.indices);
    assert.deepEqual(moved.slice(3, 6), normals.slice(3, 6));
    assert.ok(moved[2]! < 0 && moved[2]! > -1);
    assert.equal(source.positions[5], 0);
  });

  test("returns owned position and index copies when every vertex is referenced", (): void => {
    const source: IAutoMovieConstructionRealization.IMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      coordinates: [0, 0, 0, 0, 0.5, 0, 0, 1, 0],
      indices: [0, 1, 2],
      owners: ["tri"],
    };

    const maps: (Int32Array | null)[] = [];
    const copy: ReturnType<typeof trimHumanSkin> = trimHumanSkin(source, (map: Int32Array | null): void => {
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
      const mesh: ReturnType<typeof trimHumanSkin> = trimHumanSkin({
        positions: new Array<number>(trim ? 21 : 18).fill(0),
        coordinates: trim ? [...coordinates, 2, 99, 1] : [...coordinates],
        indices: [5, 4, 3, 2, 1, 0],
        owners: ["short", "unused", "full", "single"],
      });
      assert.deepEqual(mesh.coordinates, coordinates);
      assert.deepEqual(mesh.stationSpans, Float64Array.of(0, 1e-9, 0, 0, -4, 8, 7, 7));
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
      (): IAutoMovieConstructionRealization.IMesh => trimHumanSkin(source),
      /missing vertex 5/u,
    );
  });
});
