import type { IAutoMovieEnvironmentGroundGeometry } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listGroundCorners } from "./listGroundCorners";

function field(x: number, width: number): IAutoMovieEnvironmentGroundGeometry {
  return {
    kind: "ground", spaceId: "a", surfaceId: "s", key: "s",
    boundary: [{ x, z: 0 }, { x: x + 1, z: 0 }, { x: x + 1, z: 1 }, { x, z: 1 }],
    holes: [],
    rule: {
      kind: "heightfield", originX: x, originZ: 0, spacingX: width, spacingZ: 1,
      columns: 2, rows: 2, samples: [0, 0, 0, 1],
    },
  };
}

test("reports the same missing ground area at translated origins", () => {
  for (const x of [0, 100000, 100000000]) {
    const errors: unknown[] = [];
    // A heightfield extends by its clamped edge samples, a graded rule ends at its extent.
    const ground = listGroundCorners({ ...field(x, 0.5), depth: 0 }, (e) => errors.push(e.value));
    assert.ok(ground);
    assert.equal(ground.spread, 0.25);
    assert.equal(ground.holds, "nothing");
    assert.equal(ground.isWhole, true);
    assert.equal(errors.length, 0);
    const partial = listGroundCorners({
      ...field(x, 1),
      holes: [[
        { x: x + 0.125, z: 0.125 }, { x: x + 0.375, z: 0.125 },
        { x: x + 0.375, z: 0.375 }, { x: x + 0.125, z: 0.375 },
      ]],
      depth: 0.25,
      rule: {
        kind: "graded", extent: { x, z: 0, width: 0.5, depth: 1 },
        relief: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
        beds: [], tolerance: 0.01,
      },
    }, (e) => errors.push(e.value));
    assert.ok(partial);
    assert.equal(partial.isWhole, false);
    assert.equal(partial.holds, "volume");
    assert.deepEqual(errors, [0.5]);
  }
});

test("indexes the rim once including the sides of a hole at finite depth", () => {
  for (const count of [32, 64]) {
    let reads: number = 0;
    const source = field(0, 1);
    const rim = Array.from({ length: count }, (_, i) => {
      const angle = -2 * Math.PI * i / count;
      return {
        get x() { ++reads; return 0.5 + 0.25 * Math.cos(angle); },
        z: 0.5 + 0.25 * Math.sin(angle),
      };
    });
    const result = listGroundCorners({ ...source, holes: [rim], depth: 0.25 },
      () => assert.fail("Unexpected finding for the complete ground"));
    assert.ok(result);
    assert.equal(result.isWhole, true);
    assert.equal(result.holds, "volume");
    let walls: number = 0;
    const p = result.corners;
    for (let i = 0; i < p.length; i += 9)
      if ((p[i + 3]! - p[i]!) * (p[i + 8]! - p[i + 2]!) ===
          (p[i + 6]! - p[i]!) * (p[i + 5]! - p[i + 2]!)) ++walls;
    assert.ok(walls >= 2 * (count + 4));
    assert.ok(reads <= 10 * count, `${reads} reads for ${count} points`);
  }
});
