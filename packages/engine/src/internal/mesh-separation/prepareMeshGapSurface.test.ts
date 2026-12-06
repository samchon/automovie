import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IMeshGapSurface } from "./IMeshGapSurface";
import { prepareMeshGapSurface } from "./prepareMeshGapSurface";

describe("prepareMeshGapSurface", () => {
  test("copies each indexed triangle's corners with its box and centre", () => {
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 2, 0, 0, 0, 2, 0, 1, 1, 4],
      indices: [0, 1, 2, 1, 3, 2],
      normals: null,
      uvs: null,
      skin: null,
    };
    const surface: IMeshGapSurface = prepareMeshGapSurface(mesh, "Gap");
    mesh.positions.fill(9);
    assert.ok(surface.root.type === "leaf");
    assert.deepEqual([surface.root.low, surface.root.high], [[0, 0, 0], [2, 2, 4]]);
    const [first, second] = surface.root.triangles;
    assert.deepEqual(Array.from(second!.corners), [2, 0, 0, 1, 1, 4, 0, 2, 0]);
    assert.deepEqual([second!.low, second!.high, second!.centre], [[0, 0, 0], [2, 2, 4], [1, 1, 2]]);
    assert.deepEqual(first!.centre, [1, 1, 0]);
  });

  test("refuses a mesh without triangles and a foreign index", () => {
    const empty: IAutoMovieMesh = { positions: [], indices: [], normals: null, uvs: null, skin: null };
    assert.throws(() => prepareMeshGapSurface(empty, "Gap"), /Gap needs at least one triangle/);
    assert.throws(
      () => prepareMeshGapSurface({ ...empty, positions: [0, 0, 0], indices: [0, 0, 1] }, "Gap"),
      /Gap indexes a vertex/,
    );
  });
});
