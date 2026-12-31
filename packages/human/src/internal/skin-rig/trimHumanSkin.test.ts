import type { IAutoMovieConstructionRealization } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { smoothSkinNormals } from "./smoothSkinNormals";
import { trimHumanSkin } from "./trimHumanSkin";

describe("trimHumanSkin", (): void => {
  test.each([32, 64])("packed geometry reads each of %i triangles once and retains every physical row", (n) => {
    const corners = Uint32Array.from(Array.from({ length: n }, (_, i) => [0, i + 1, i + 2]).flat());
    let reads = 0;
    const indices = new Proxy(corners, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const source = {
      positions: Float64Array.from({ length: 3 * (n + 2) }, (_, i) => i),
      coordinates: new Float64Array(3 * (n + 2)), owners: ["skin"], indices,
      boundaries: { rim: Int32Array.of(0, 1, 2) },
    };
    const full = trimHumanSkin({ ...source, indices: corners });
    const physical = trimHumanSkin(source, "geometry");
    assert.equal(reads, corners.length);
    assert.deepEqual(physical.positions, full.positions);
    assert.deepEqual(physical.indices, full.indices);
    assert.equal(physical.boundaries, source.boundaries);
    // A single unused interior row must take the full compaction path.
    corners[corners.length - 2] = n + 1;
    corners[corners.length - 4] = n - 1;
    const sparse = { ...source, indices: corners };
    const mapped = trimHumanSkin(sparse);
    assert.equal(mapped.positions.length, 3 * (n + 1));
    assert.deepEqual(trimHumanSkin(sparse, "geometry"), {
      positions: mapped.positions, indices: mapped.indices, boundaries: mapped.boundaries,
    });
    corners[0] = n + 2;
    assert.throws(() => trimHumanSkin(sparse, "geometry"), /missing vertex/u);
  });

  test.each([32, 64])("physical trim keeps all %i triangles without reading binding stations", (n) => {
    const positions = Array.from({ length: 3 * (n + 3) }, (_, i) => i);
    const indices = Array.from({ length: n }, (_, i) => [1, i + 2, i + 3]).flat();
    let reads = 0;
    const coordinates = new Proxy(positions.map((v) => v % 3 ? v : 0), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const source = { positions, indices, coordinates, owners: ["skin"] };
    const full = trimHumanSkin(source);
    assert.equal(reads, 3 * (n + 2));
    reads = 0;
    let ownerReads = 0;
    const owners = new Proxy(source.owners, {
      get(target, key) {
        if (key === "map" || key === "0") ++ownerReads;
        return Reflect.get(target, key);
      },
    });
    const physical = trimHumanSkin({ ...source, owners }, "geometry");
    assert.equal(ownerReads, 0);
    assert.deepEqual(physical, { positions: full.positions, indices: full.indices });
    assert.equal(reads, n + 2);
    assert.throws(() => trimHumanSkin({ ...source, owners: new Array<string>(1) }, "geometry"), /material coordinate/u);
    for (const invalid of [1, -1, 0.5, NaN]) {
      coordinates[3] = invalid;
      assert.throws(() => trimHumanSkin(source, "geometry"), /material coordinate/u);
    }
  });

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

  test("packed prefix and split charts keep their own triangle and partner rows", () => {
    for (const used of [[0, 1, 2, 3], [0, 1, 2], [0, 2, 3]]) {
      const partners = Int32Array.of(3, 2, 1, 0);
      const indices = Uint32Array.from(used.length === 4 ? [2, 0, 1, 2, 3, 0] : [...used].reverse());
      const source = {
        positions: Float64Array.from({ length: 12 }, (_, i) => i),
        coordinates: new Float64Array(12),
        owners: ["skin"],
        indices,
        partners,
      };
      const maps: (Int32Array | null)[] = [];
      const mesh = trimHumanSkin(source, (map) => maps.push(map));
      assert.deepEqual(mesh.indices, Array.from(indices, (row) => used.indexOf(row)));
      assert.deepEqual(mesh.partners, Int32Array.from(used, (row) => used.indexOf(partners[row]!)));
      assert.equal(mesh.partners === partners, used.length === 4);
      assert.deepEqual(maps, [used.length === 4 ? null : Int32Array.from([0, 1, 2, 3], (v) => used.indexOf(v))]);
      indices.fill(0);
      assert.ok(mesh.indices.includes(2));
    }
  });

  test("a stale partner table cannot authorize copying a different physical row through a trim", () => {
    for (const indices of [Uint32Array.of(0, 1, 2, 0, 2, 3), Uint32Array.of(0, 1, 3)]) {
      const source = {
        positions: new Float64Array(12), coordinates: new Float64Array(12), owners: ["skin"], indices,
      };
      // Coincidence cannot decide which side owns the same location.
      for (const partners of [Int32Array.of(3, 2, 1), Int32Array.of(3, 2, 1, 1), Int32Array.of(4, 2, 1, 0)]) {
        let published = false;
        assert.throws(() => trimHumanSkin({ ...source, partners }, () => { published = true; }), /sagittal partner/u);
        assert.equal(published, false);
        assert.throws(() => trimHumanSkin({ ...source, partners }, "geometry"), /sagittal partner/u);
      }
      const partial = { ...source, partners: Int32Array.of(3, -1, -1, 0) };
      assert.deepEqual(trimHumanSkin(partial).partners, trimHumanSkin(partial, "geometry").partners);
    }
  });

  test("forearm, palm and knee tapes retain separate closed paths across discarded rows", () => {
    const names = ["wrist", "palmWrist", "knuckle", "palm", "lowerThigh", "knee", "lowerPatella", "calf"]
      .flatMap((part) => [part, part + ".right"]);
    const boundaries = Object.fromEntries(names.map((name, i) =>
      [name, Int32Array.of(4 * i + 3, 4 * i + 1, 4 * i + 2)]));
    const source = {
      positions: Float64Array.from({ length: names.length * 12 }, (_, i) => i),
      coordinates: new Float64Array(names.length * 12),
      indices: Uint32Array.from(names.flatMap((name) => Array.from(boundaries[name]!))),
      owners: ["skin"], boundaries, openBoundaries: new Set<string>(),
    };
    for (const mesh of [trimHumanSkin(source), trimHumanSkin(source, "geometry")]) {
      assert.deepEqual(mesh.openBoundaries, new Set());
      for (const [i, name] of names.entries()) {
        const path = mesh.boundaries![name]!;
        assert.deepEqual(path, Int32Array.of(3 * i + 2, 3 * i, 3 * i + 1), name);
        assert.deepEqual(Array.from(path, (v) => mesh.positions[3 * v]),
          Array.from(boundaries[name]!, (v) => source.positions[3 * v]), name);
      }
    }
  });

  test("coincident opposing rims keep their own physical rows through both trims", () => {
    const source = {
      positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1),
      coordinates: new Float64Array(15),
      indices: Uint32Array.of(1, 2, 4, 4, 2, 3),
      owners: ["lips"],
      boundaries: { upper: Int32Array.of(2, 1, 4), lower: Int32Array.of(2, 3, 4) },
      openBoundaries: new Set(["upper", "lower"]),
      net: {
        rims: { lip: [Int32Array.of(2, 1, 4), Int32Array.of(2, 3, 4)] as const },
        splits: [Int32Array.of(4, 1, 2)],
        cuts: [{ owner: 0, occurrence: null, edges: Int32Array.of(2, 1, 1, 4) }],
      },
    };
    for (const trimmed of [trimHumanSkin(source), trimHumanSkin(source, "geometry")]) {
      assert.deepEqual(trimmed.openBoundaries, new Set(["upper", "lower"]));
      assert.deepEqual(trimmed.boundaries, {
        upper: Int32Array.of(1, 0, 3), lower: Int32Array.of(1, 2, 3),
      });
      assert.deepEqual(trimmed.net, {
        rims: { lip: [Int32Array.of(1, 0, 3), Int32Array.of(1, 2, 3)] },
        splits: [Int32Array.of(3, 0, 1)],
        cuts: [{ owner: 0, occurrence: null, edges: Int32Array.of(1, 0, 0, 3) }],
      });
    }
    const lost = { ...source, net: { ...source.net, splits: [Int32Array.of(4, 0, 2)] } };
    assert.throws(() => trimHumanSkin(lost), /split lost physical row 0/u);
    assert.throws(() => trimHumanSkin(lost, "geometry"), /split lost physical row 0/u);
    source.boundaries.upper[1] = 0;
    assert.throws(() => trimHumanSkin(source), /upper lost physical row 0/u);
    assert.throws(() => trimHumanSkin(source, "geometry"), /upper lost physical row 0/u);
    const dense = { ...source, indices: Uint32Array.of(0, 1, 2, 2, 3, 4) };
    dense.boundaries.upper[1] = 5;
    assert.throws(() => trimHumanSkin(dense, "geometry"), /upper lost physical row 5/u);
    assert.throws(() => trimHumanSkin({ ...dense, openBoundaries: new Set(["unknown"]) }),
      /Open boundary unknown/u);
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
