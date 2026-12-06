import type { IAutoMovieBicubicAtlasGeometry, IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { realizeGeometry } from "./realizeGeometry";

/** The unit bicubic plane patch: an affine 4 x 4 control grid over [0, 1]^2. */
const plane = (maxVertices: number): IAutoMovieBicubicAtlasGeometry => ({
  type: "bicubic-atlas",
  topologyDomain: "generic-plane",
  controls: Array.from({ length: 16 }, (_: unknown, i: number): { x: number; y: number; z: number } => ({ x: (i % 4) / 3, y: Math.floor(i / 4) / 3, z: 0 })),
  patches: [{ id: "plane", controlIds: Array.from({ length: 16 }, (_: unknown, i: number): number => i) }],
  tolerance: 0.001,
  maxCells: 16,
  maxVertices,
});

/** The plane plus a second affine square sharing its x = 1 column, which needs more than five vertices. */
function pair(maxVertices: number): IAutoMovieBicubicAtlasGeometry {
  const recipe: IAutoMovieBicubicAtlasGeometry = plane(maxVertices);
  const second: number[] = [];
  for (let row: number = 0; row < 4; ++row)
    for (let column: number = 0; column < 4; ++column) {
      if (column === 0) second.push(4 * row + 3);
      else {
        second.push(recipe.controls.length);
        recipe.controls.push({ x: 1 + column / 3, y: row / 3, z: 0 });
      }
    }
  recipe.patches.push({ id: "second", controlIds: second });
  return recipe;
}

describe("realizeGeometry", (): void => {
  test("tessellates a primitive completely", (): void => {
    const result = realizeGeometry({ type: "primitive", shape: { type: "box", width: 2, height: 2, depth: 2 } });
    assert.deepEqual([result.complete, result.diagnostics, result.mesh.positions.length], [true, [], 72]);
  });

  test("passes a mesh through as it is", (): void => {
    const mesh: IAutoMovieMesh = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2], skin: null };
    const result = realizeGeometry({ type: "mesh", mesh });
    assert.equal(result.mesh, mesh);
    assert.deepEqual([result.complete, result.diagnostics], [true, []]);
  });

  test("realizes a bicubic atlas and refuses a partial one only when completeness is required", (): void => {
    assert.equal(realizeGeometry(plane(128), "complete").complete, true);
    const partial = realizeGeometry(pair(5));
    assert.equal(partial.complete, false);
    assert.throws(() => realizeGeometry(pair(5), "complete"), /^Error: Bicubic atlas processing is incomplete: /);
  });
});
