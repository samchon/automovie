import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tessellateToMesh } from "./tessellateToMesh";

describe("tessellateToMesh", (): void => {
  test("publishes a primitive's tessellation as an unskinned mesh without texture coordinates", (): void => {
    const mesh: IAutoMovieMesh = tessellateToMesh({ type: "box", width: 2, height: 2, depth: 2 });
    assert.equal(mesh.uvs, null);
    assert.equal(mesh.skin, null);
    assert.equal(mesh.positions.length, 72);
    assert.equal(mesh.normals!.length, 72);
    assert.equal(mesh.indices!.length, 36);
    assert.ok(mesh.positions.every((value: number): boolean => Math.abs(value) === 1));
  });
});
