import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { triangles } from "./triangles";

const mesh = (positions: number[], indices: number[] | null = null): IAutoMovieMesh => ({ positions, indices, normals: null, uvs: null, skin: null });

describe("triangles", () => {
  test("projects each triangle with its vertices, ordinal, twice signed area and box", () => {
    const m: IAutoMovieMesh = mesh([0, 0, 5, 2, 0, 6, 0, 2, 7]);
    assert.deepEqual(triangles(m, [0, 1, 2]), [
      {
        points: [
          [0, 0, 5],
          [2, 0, 6],
          [0, 2, 7],
        ],
        vertices: [0, 1, 2],
        ordinal: 0,
        area: 4,
        bounds: [0, 0, 2, 2],
      },
    ]);
    // Looking along x: (u, v) = (y, z).
    const [along] = triangles(m, [1, 2, 0]);
    assert.deepEqual(along!.points, [
      [0, 5, 0],
      [0, 6, 2],
      [2, 7, 0],
    ]);
    assert.equal(along!.area, -2);
    assert.deepEqual(along!.bounds, [0, 5, 2, 7]);
    const indexed = triangles(mesh([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], [1, 3, 2, 0, 1, 2]), [0, 1, 2]);
    assert.deepEqual(
      indexed.map((t): unknown => [t.vertices, t.ordinal, t.area]),
      [
        [[1, 3, 2], 0, 1],
        [[0, 1, 2], 1, 1],
      ],
    );
  });

  test("refuses incomplete buffers and an overflowing projected area", () => {
    assert.throws(() => triangles(mesh([0, 0, 0, 1, 0]), [0, 1, 2]), /triangle buffers/);
    assert.throws(() => triangles(mesh([0, 0, 0, 1e308, 0, 0, 0, 1e308, 0]), [0, 1, 2]), /projected area must remain finite/);
  });
});
