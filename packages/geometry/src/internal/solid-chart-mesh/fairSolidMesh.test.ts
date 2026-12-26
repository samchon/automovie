import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { solidMeshCreate } from "../solid-mesh/solidMeshCreate";
import { fairSolidMesh } from "./fairSolidMesh";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

/** Rows of every factor that was prepared. */
const PREPARED: number[] = vi.hoisted(() => []);
vi.mock(import("../sparse-linear-algebra/prepareSparseLdl"), async (load) => {
  const { prepareSparseLdl } = await load();
  return {
    prepareSparseLdl: (diagonal, edges) => {
      PREPARED.push(diagonal.length);
      return prepareSparseLdl(diagonal, edges);
    },
  };
});

/** A square patch of unit cells about the origin, whose places take a height. */
function patch(
  half: number = 3,
  height: (x: number, y: number) => number = (x, y) => x === 0 && y === 0 ? 0.25 : 0,
): IAutoMovieSolidMesh.IMesh {
  const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
  const side: number = 2 * half + 1;
  for (let y: number = -half; y <= half; ++y)
    for (let x: number = -half; x <= half; ++x) {
      const i: number = mesh.positions.length / 3;
      mesh.positions.push(x, y, height(x, y));
      if (x < half && y < half)
        mesh.indices.push(i, i + 1, i + side + 1, i, i + side + 1, i + side);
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

  test("flattens a wide region as closely as a narrow one, with one factor", (): void => {
    const half: number = 30;
    const side: number = 2 * half + 1;
    // The bumps end 8 cells from the middle, and no place outside the region is raised.
    const mesh: IAutoMovieSolidMesh.IMesh = patch(half, (x, y) =>
      Math.max(Math.abs(x), Math.abs(y)) <= 8 ? ((7 * x + 13 * y + 300) % 11) / 40 : 0);
    PREPARED.length = 0;
    const result: ReturnType<typeof fairSolidMesh> = fairSolidMesh(mesh, [
      { vertices: [(side * side - 1) / 2], radius: 24 },
    ]);
    assert.ok(result.success);
    assert.deepEqual(PREPARED, [result.value]);
    assert.ok(result.value > 17 * 17);
    for (let i: number = 0; i < side * side; ++i) {
      assert.ok(Math.abs(mesh.positions[3 * i]! - (i % side - half)) <= 1e-10);
      assert.ok(Math.abs(mesh.positions[3 * i + 1]! - (Math.floor(i / side) - half)) <= 1e-10);
      assert.ok(Math.abs(mesh.positions[3 * i + 2]!) <= 1e-10, `${mesh.positions[3 * i + 2]} at ${i}`);
    }
  });

  test("refuses a region without a rim before moving any vertex, also beside one that has a rim", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = patch();
    const apart: IAutoMovieSolidMesh.IMesh = patch();
    const first: number = mesh.positions.length / 3;
    mesh.positions.push(...apart.positions.map((value, i) => i % 3 === 0 ? value + 20 : value));
    mesh.indices.push(...apart.indices.map((index) => index + first));
    const before: number[] = mesh.positions.slice();
    for (const regions of [
      [{ vertices: [24], radius: 10 }],
      [{ vertices: [24], radius: 1.5 }, { vertices: [first + 24], radius: 10 }],
    ]) {
      const result: ReturnType<typeof fairSolidMesh> = fairSolidMesh(mesh, regions);
      assert.ok(!result.success);
      assert.match(result.errors[0]!.reason, /no rim/);
      assert.ok(mesh.positions.every((v: number, i: number): boolean => v === before[i]));
    }
  });
});
