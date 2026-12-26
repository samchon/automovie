import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmMorphLayoutOperations } from "../index";

function target(name: string, ...indices: number[]): IAutoMovieMeshMorphTarget {
  return { name, indices, positions: indices.flatMap(() => [0, 0.25, 0]), normals: null };
}

describe("AutoMovieFilmMorphLayoutOperations", (): void => {
  test("partition groups overlapping targets across meshes of unrelated sizes", (): void => {
    // 4 disjoint triangles (12 vertices): t0 & t2 meet on triangle 1; t1 & t3 share vertex 6.
    const small = AutoMovieFilmMorphLayoutOperations.partition(
      {},
      12,
      Array.from({ length: 12 }, (_, i) => i),
      [target("a", 3), target("b", 6), target("c", 5), target("d", 6, 10)],
    );
    assert.deepEqual(small.regions, [[0, 2], [1, 3]]);
    assert.deepEqual([...small.start], [0, 1, 2, 4]);

    // Unrelated larger mesh with 3 targets and contact regions splitting triangles.
    const largeIndices: number[] = Array.from({ length: 24 }, (_, i) => i);
    const vertexRegions: Int8Array = new Int8Array(24).fill(-1);
    vertexRegions[0] = 0;
    vertexRegions[1] = 0;
    vertexRegions[2] = 0;
    const large = AutoMovieFilmMorphLayoutOperations.partition(
      { contact: { regions: [], carriers: [], vertexRegions, pairs: [[0, 1]], clearance: 0 } },
      24,
      largeIndices,
      [target("x", 0, 1), target("y", 18), target("z", 21)],
    );
    assert.deepEqual(large.regions, [[0], [1], [2]]);
    assert.equal(large.order.length, 8);
  });

  test("size fits unrelated counts and limits and throws RangeError on overflow", (): void => {
    const tight = { textureSize: 32, layers: 2, targets: 4 };
    assert.deepEqual(AutoMovieFilmMorphLayoutOperations.size(0, tight), [1, 1, 1]);
    assert.deepEqual(AutoMovieFilmMorphLayoutOperations.size(1024, tight), [32, 32, 1]);
    assert.deepEqual(AutoMovieFilmMorphLayoutOperations.size(1025, tight), [32, 17, 2]);
    assert.throws(
      (): unknown => AutoMovieFilmMorphLayoutOperations.size(2049, tight),
      RangeError,
    );
    // Default WebGL 2 limits without explicit limits.
    assert.deepEqual(AutoMovieFilmMorphLayoutOperations.size(2048 * 2048), [2048, 2048, 1]);
    assert.deepEqual(AutoMovieFilmMorphLayoutOperations.size(2048 * 2048 + 1), [2048, 1025, 2]);
  });

  test("textures plans position and normal tables across unrelated mesh counts and limits", (): void => {
    const posOnly = AutoMovieFilmMorphLayoutOperations.textures(
      { vertices: 250, targets: 2, positions: 400, normals: 0 },
      { textureSize: 64, layers: 2, targets: 4 },
    );
    assert.deepEqual(posOnly.map(({ role }) => role), ["positionOffsets", "positionEntries"]);
    for (const tex of posOnly)
      assert.ok(tex.width <= 64 && tex.height <= 64 && tex.layers <= 2);

    const withNormals = AutoMovieFilmMorphLayoutOperations.textures(
      { vertices: 50, targets: 3, positions: 120, normals: 80 },
      { textureSize: 128, layers: 2, targets: 4 },
    );
    assert.deepEqual(withNormals.map(({ role }) => role), [
      "positionOffsets",
      "positionEntries",
      "normalOffsets",
      "normalEntries",
    ]);

    assert.throws(
      (): unknown =>
        AutoMovieFilmMorphLayoutOperations.textures(
          { vertices: 10, targets: 5, positions: 10, normals: 0 },
          { textureSize: 64, layers: 1, targets: 4 },
        ),
      RangeError,
    );
    assert.throws(
      (): unknown =>
        AutoMovieFilmMorphLayoutOperations.textures(
          { vertices: 10, targets: 2, positions: 4097, normals: 0 },
          { textureSize: 64, layers: 1, targets: 4 },
        ),
      RangeError,
    );
  });
});
