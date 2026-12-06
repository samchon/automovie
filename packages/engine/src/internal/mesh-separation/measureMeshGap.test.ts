import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureMeshGap } from "./measureMeshGap";
import { prepareMeshGapSurface } from "./prepareMeshGapSurface";

/** A row of `count` right triangles with legs of 1 m in the plane z, 3 m apart along x. */
function row(count: number, z: number): IAutoMovieMesh {
  const positions: number[] = [];
  for (let at: number = 0; at < count; ++at)
    positions.push(3 * at, 0, z, 3 * at + 1, 0, z, 3 * at, 1, z);
  return { positions, indices: null, normals: null, uvs: null, skin: null };
}

describe("measureMeshGap", () => {
  test("measures the least distance between deep hierarchies in either order", () => {
    const low = prepareMeshGapSurface(row(40, 0), "Low");
    const high = prepareMeshGapSurface(row(40, 2.5), "High");
    assert.ok(low.root.type === "branch");
    assert.equal(measureMeshGap(low, high), 2.5);
    assert.equal(measureMeshGap(high, low), 2.5);
  });

  test("reads touching surfaces as zero", () => {
    const low = prepareMeshGapSurface(row(1, 0), "Low");
    const touching = prepareMeshGapSurface(
      { positions: [1, 0, 0, 2, 0, 0, 1, 1, 1], indices: null, normals: null, uvs: null, skin: null },
      "Touching",
    );
    assert.equal(measureMeshGap(low, touching), 0);
  });
});
