import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISolidSplitVertex } from "./ISolidSplitVertex";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { MOTION_KEY_ZERO } from "../exact-polynomials/motionKeyFraction";
import { solidSplitWriteMesh } from "./solidSplitWriteMesh";

function vertex(x: number): ISolidSplitVertex {
  return { point: { x, y: 0, z: 0 }, normal: { x: 0, y: 0, z: 1 }, uv: { x, y: 1 }, color: { x: 1, y: 1, z: 1 }, relief: x, distance: MOTION_KEY_ZERO };
}

describe("solidSplitWriteMesh", () => {
  test("writes each vertex record once and indexes repeats", () => {
    const source: IAutoMovieMesh = { positions: [], normals: [], uvs: [], colors: [], reliefWeights: [], indices: [], skin: null };
    const writer = solidSplitWriteMesh(source);
    const [a, b, c, d] = [vertex(0), vertex(1), vertex(2), vertex(3)];
    writer.triangle(a, b, c);
    writer.triangle(a, c, d);
    assert.deepEqual(writer.mesh.indices, [0, 1, 2, 0, 2, 3]);
    assert.deepEqual(writer.mesh.positions, [0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0]);
    assert.deepEqual(writer.mesh.uvs, [0, 1, 1, 1, 2, 1, 3, 1]);
    assert.deepEqual(writer.mesh.reliefWeights, [0, 1, 2, 3]);
    assert.equal(writer.mesh.colors!.length, 12);
    assert.equal(writer.mesh.normals!.length, 12);
  });

  test("keeps only the attributes the source mesh carries", () => {
    const writer = solidSplitWriteMesh({ positions: [], normals: null, uvs: null, indices: [], skin: null });
    writer.triangle(vertex(0), vertex(1), vertex(2));
    assert.equal(writer.mesh.normals, null);
    assert.equal(writer.mesh.uvs, null);
    assert.equal("colors" in writer.mesh, false);
    assert.equal("reliefWeights" in writer.mesh, false);
  });
});
