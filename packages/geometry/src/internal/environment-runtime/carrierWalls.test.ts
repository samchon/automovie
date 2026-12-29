import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { weldDistance } from "../mesh-topology/weldDistance";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { spatialPathTable } from "../spatial-path/spatialPathTable";
import { ENVIRONMENT_KINDS } from "./ENVIRONMENT_KINDS";
import type { ICarrierHole } from "./ICarrierHole";
import { carrierRun } from "./carrierRun";
import { carrierWalls } from "./carrierWalls";

describe("carrierWalls", () => {
  it("welds doorway ends at both path and subdivision cuts without losing a solid band", () => {
    const table = spatialPathTable({ join: "straight", points: [0, 2, 4].map((z) => ({ x: 0, y: 0, z })) })!;
    const wall = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 0.05 }, { x: 0, y: 0.05 }];
    const delta = 4 * Number.EPSILON;
    assert.equal(carrierRun(table, wall, 1 - delta, 3 + delta, 2).length, 2);
    assert.equal(carrierRun(table, wall, 2 - delta, 3, 2).length, 1);
    assert.equal(carrierRun(table, wall, 1 - 0.001, 3 + 0.001, 2).length, 4);
  });

  it("drops only axial runs within weld distance at both ends and between doorways", () => {
    const runs = (gap: number) => carrierWalls({
      wall: 0.05, clearance: 0.15, open: ["-x", "+x", "-y"], finish: { color: "#cccccc" },
    }, { min: { x: -1, y: -1, z: 0 }, max: { x: 1, y: 1, z: 0 } }, new Map([
      ["+y", [
        { stop: "low", low: -1, high: 1, from: gap, to: 2 },
        { stop: "high", low: -1, high: 1, from: 2 + gap, to: 4 - gap },
      ]],
    ]), 0, 4).map(({ from, to }) => [from, to]);
    assert.deepEqual(runs(4 * Number.EPSILON), []);
    assert.deepEqual(runs(0.001), [[0, 0.001], [2, 2.001], [3.999, 4]]);
  });

  it("merges cuts within weld distance while keeping doorways open across their full height", () => {
    const inner = {
      min: { x: -0.7, y: -0.7, z: 0 },
      max: { x: 0.7, y: 0.7, z: 0 },
    };
    const casing = {
      wall: 0.15,
      clearance: 0.05,
      open: ["-x", "+x", "-y"] as const,
      finish: { color: "#cccccc" },
    };
    const ulp = Number.EPSILON;
    // Two 1.4 m doorways on "+y" whose edges differ by a few ulps from each other and from `first`/`last` (-0.7, 0.7).
    const holes = new Map<string, readonly ICarrierHole[]>([
      [
        "+y",
        [
          { stop: "s0", low: -0.7 - 2 * ulp, high: 0.7 + 2 * ulp, from: 0, to: 2.1 },
          { stop: "s1", low: -0.7 + 4 * ulp, high: 0.7 - 4 * ulp, from: 3, to: 5.1 },
        ],
      ],
    ]);
    const runs = carrierWalls(casing, inner, holes, 0, 6);
    const tol = weldDistance(1);
    for (const run of runs) {
      assert.equal(planarRingFailure(run.outline, "section outer ring"), null);
      const xs = run.outline.map((p) => p.x);
      assert.ok(Math.max(...xs) - Math.min(...xs) > tol);
    }
    // Only the solid bands between/above the two doorways remain: [2.1, 3] and [5.1, 6].
    assert.deepEqual(
      runs.map(({ from, to }) => [from, to]),
      [[2.1, 3], [5.1, 6]],
    );

    // Interior holes whose neighboring edges differ by a few ulps merge without leaving a sliver run.
    const splitHoles = new Map<string, readonly ICarrierHole[]>([
      [
        "+y",
        [
          { stop: "s0", low: -0.7 + ulp, high: 0.0, from: 0, to: 2.0 },
          { stop: "s1", low: 0.0 + 3 * ulp, high: 0.4, from: 3.0, to: 5.0 },
        ],
      ],
    ]);
    const splitRuns = carrierWalls(casing, inner, splitHoles, 0, 6);
    for (const run of splitRuns) {
      assert.equal(planarRingFailure(run.outline, "section outer ring"), null);
      const xs = run.outline.map((p) => p.x);
      assert.ok(Math.max(...xs) - Math.min(...xs) > tol);
    }
    // Band [-0.7, 0] is open on [0, 2] -> solid [2, 6]; band [0, 0.4] is open on [3, 5] -> solid [0, 3] and [5, 6];
    // band [0.4, 0.7] is solid [0, 6].
    assert.deepEqual(
      splitRuns.map(({ from, to }) => [from, to]),
      [[2, 6], [0, 3], [5, 6], [0, 6]],
    );

    // ENVIRONMENT_KINDS.terrain.models carries the exact planting species path for diagnostics.
    const oak = { type: "reference", target: "model", id: "oak" } as const;
    const terrainUses = ENVIRONMENT_KINDS.terrain.models!({
      type: "terrain",
      width: 20,
      depth: 20,
      tolerance: 0.1,
      finish: { color: "#556644" },
      relief: { type: "plane" },
      plantings: [{
        id: "grove",
        area: { type: "rectangle", x: 0, z: 0, width: 10, depth: 10 },
        species: [{ id: "oak-1", model: oak, trunk: 0.3 }],
      }],
    });
    assert.deepEqual(terrainUses, [{
      model: oak,
      stands: { name: "", path: ["plantings", "grove", "species", "oak-1"] },
    }]);
  });
});
