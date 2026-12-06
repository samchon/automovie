import type { IAutoMovieTessellation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tessellate } from "./tessellate";

// Vertex count and the low and high y of a tessellation.
function shape(mesh: IAutoMovieTessellation): [number, number, number] {
  const ys: number[] = mesh.positions.filter((_: number, at: number): boolean => at % 3 === 1);
  return [mesh.positions.length / 3, Math.min(...ys), Math.max(...ys)];
}

// Sixteen radial segments and twelve sphere rings.
describe("tessellate", (): void => {
  test("meshes a box as 24 flat-shaded corners and a plane as a zero-height box", (): void => {
    assert.deepEqual(shape(tessellate({ type: "box", width: 2, height: 4, depth: 6 })), [24, -2, 2]);
    const plane: IAutoMovieTessellation = tessellate({ type: "plane", width: 2, depth: 6 });
    assert.deepEqual([plane.positions.length / 3, plane.indices.length], [24, 36]);
    assert.ok(plane.positions.every((value: number, at: number): boolean => at % 3 !== 1 || value === 0));
  });

  test("meshes a sphere with 13 rows of 17 seam-inclusive vertices", (): void => {
    const mesh: IAutoMovieTessellation = tessellate({ type: "sphere", radius: 2 });
    assert.deepEqual(shape(mesh), [13 * 17, -2, 2]);
    assert.equal(mesh.indices.length, 12 * 16 * 6);
  });

  test("meshes a capsule as a sphere split by its body height", (): void => {
    const mesh: IAutoMovieTessellation = tessellate({ type: "capsule", radius: 1, height: 2 });
    assert.deepEqual(shape(mesh), [14 * 17, -2, 2]);
    assert.equal(mesh.indices.length, 13 * 16 * 6);
  });

  test("caps both ends of a cylinder and only the base of a cone", (): void => {
    const tube: IAutoMovieTessellation = tessellate({ type: "cylinder", radius: 1, height: 2 });
    assert.deepEqual(shape(tube), [34 + 18 + 18, -1, 1]);
    assert.equal(tube.indices.length, 96 + 48 + 48);
    const cone: IAutoMovieTessellation = tessellate({ type: "cone", radius: 1, height: 2 });
    assert.deepEqual(shape(cone), [34 + 18, -1, 1]);
    assert.equal(cone.indices.length, 96 + 48);
    // The cone's lower side ring collapses to its apex.
    assert.deepEqual(cone.positions.slice(3, 6), [0, -1, 0]);
  });
});
