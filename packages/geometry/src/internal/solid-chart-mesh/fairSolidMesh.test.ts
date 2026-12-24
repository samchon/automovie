import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidMeshCreate } from "../solid-mesh/solidMeshCreate";
import { fairSolidMesh } from "./fairSolidMesh";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

function patch(): IAutoMovieSolidMesh.IMesh {
  const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
  for (let y: number = -3; y <= 3; ++y)
    for (let x: number = -3; x <= 3; ++x) {
      const i: number = mesh.positions.length / 3;
      mesh.positions.push(x, y, x === 0 && y === 0 ? 0.25 : 0);
      if (x < 3 && y < 3)
        mesh.indices.push(i, i + 1, i + 8, i, i + 8, i + 7);
    }
  return mesh;
}

describe("fairSolidMesh", (): void => {
  test("flattens a bump and its coincident copy with both rim rings fixed", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = patch();
    mesh.positions.push(0, 0, 0.25);
    // The six incident edges are shorter than 1.5 mm and two steps exceed it.
    // The planar patch has zero umbrella energy on every interior row.
    const result: ReturnType<typeof fairSolidMesh> = fairSolidMesh(mesh, [
      { vertices: [24, 49], radius: 1.5 },
    ]);
    assert.ok(result.success);
    assert.equal(result.value, 7);
    for (let i: number = 0; i < 50; ++i) {
      const x: number = i === 49 ? 0 : i % 7 - 3;
      const y: number = i === 49 ? 0 : Math.floor(i / 7) - 3;
      const tolerance: number = Math.max(Math.abs(x), Math.abs(y)) >= 2 ? 0 : 1e-10;
      assert.ok(Math.abs(mesh.positions[3 * i]! - x) <= tolerance);
      assert.ok(Math.abs(mesh.positions[3 * i + 1]! - y) <= tolerance);
      assert.ok(Math.abs(mesh.positions[3 * i + 2]!) <= tolerance);
    }
  });

  test("refuses a region without a rim before moving any vertex", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = patch();
    const before: number[] = mesh.positions.slice();
    const result: ReturnType<typeof fairSolidMesh> = fairSolidMesh(mesh, [
      { vertices: [24], radius: 10 },
    ]);
    assert.ok(!result.success);
    assert.match(result.errors[0]!.reason, /no rim/);
    assert.ok(mesh.positions.every((v: number, i: number): boolean => v === before[i]));
  });
});
