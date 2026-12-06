import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    assert.deepEqual(minimizeMeshClearance(triangle(0.5), triangle(0), "z", 0.5), []);
    assert.deepEqual(minimizeMeshClearance(triangle(0), triangle(0), "z"), []);
  });

  test("lifts each corner of a coincident triangle by the whole deficit", () => {
    // Every corner is itself a clipped witness with weight 1, so each needs the
    // full deficit 0.25 and no corner may exceed it.
    const moved: { vertex: number; distance: number }[] = minimizeMeshClearance(triangle(0), triangle(0), "z", 0.25);
    assert.deepEqual(
      moved.map((m: { vertex: number }): number => m.vertex),
      [0, 1, 2],
    );
    for (const m of moved) assert.ok(Math.abs(m.distance - 0.25) <= 1e-6, `${m.vertex}: ${m.distance}`);
  });

  test("refuses a negative clearance", () => {
    assert.throws(() => minimizeMeshClearance(triangle(0), triangle(0), "z", -1), /must be nonnegative/);
  });
});
