import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { minimizeMeshClearance } from "./minimizeMeshClearance";

const triangle = (z: number): IAutoMovieMesh => ({
  positions: [0, 0, z, 1, 0, z, 0, 1, z],
  normals: null,
  uvs: null,
  indices: null,
  skin: null,
});

describe("minimizeMeshClearance", () => {
  test("moves nothing when every gap already meets the clearance", () => {
    assert.deepEqual(minimizeMeshClearance(triangle(0.5), triangle(0), "z", 0.5), { success: true, value: [] });
    assert.deepEqual(minimizeMeshClearance(triangle(0), triangle(0), "z"), { success: true, value: [] });
  });

  test("lifts each corner of a coincident triangle by the whole deficit", () => {
    // Every corner is itself a clipped witness with weight 1, so each needs the
    // full deficit 0.25 and no corner may exceed it.
    const result = minimizeMeshClearance(triangle(0), triangle(0), "z", 0.25);
    assert.ok(result.success);
    const moved: { vertex: number; distance: number }[] = result.value;
    assert.deepEqual(
      moved.map((m: { vertex: number }): number => m.vertex),
      [0, 1, 2],
    );
    for (const m of moved) assert.ok(Math.abs(m.distance - 0.25) <= 1e-6, `${m.vertex}: ${m.distance}`);
  });

  test("takes a negative clearance as none and tells it", () => {
    const result = minimizeMeshClearance(triangle(-0.25), triangle(0), "z", -1);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path, value }) => [path, value]), [["$input.clearance", -1]]);
    assert.deepEqual(result.value?.map(({ vertex }) => vertex), [0, 1, 2]);
    for (const { distance } of result.value ?? []) assert.ok(Math.abs(distance - 0.25) <= 1e-6, `${distance}`);
  });

  test("has nothing to give for a mesh without whole triangles", () => {
    const result = minimizeMeshClearance({ ...triangle(0), indices: [0, 1] }, triangle(0), "z", 0.25);
    assert.equal(result.success, false);
    assert.equal(result.value, null);
  });
});
