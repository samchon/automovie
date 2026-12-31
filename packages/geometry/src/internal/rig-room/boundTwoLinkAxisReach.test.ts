import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryRigRoomOperations } from "../../index";

describe("AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach", (): void => {
  test("splits unequal-link axis reach around inner reach hole and picks nearest legal branch", (): void => {
    // Link lengths b = 0.5, c = 0.3 -> outer U = 0.8, inner L = 0.2.
    // Target directly on the free Y axis at displacement (0, 0, 0): legal shifts are [-0.8, -0.2] U [0.2, 0.8].
    const pos = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
      { x: 0, y: 1, z: 0 },
      { least: -2, most: 2 },
      [{ displacement: { x: 0, y: 0, z: 0 }, firstLength: 0.5, secondLength: 0.3 }],
      0.05,
    );
    assert.equal(pos.status, "feasible");
    assert.equal(pos.intervals.length, 2);
    assert.ok(Math.abs(pos.intervals[0]!.least + 0.8) < 1e-11);
    assert.ok(Math.abs(pos.intervals[0]!.most + 0.2) < 1e-11);
    assert.ok(Math.abs(pos.intervals[1]!.least - 0.2) < 1e-11);
    assert.ok(Math.abs(pos.intervals[1]!.most - 0.8) < 1e-11);
    assert.ok(pos.nearest !== null && Math.abs(pos.nearest - 0.2) < 1e-11);

    // Negative preferred shift selects the lower branch -0.2.
    const neg = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
      { x: 0, y: 1, z: 0 },
      { least: -2, most: 2 },
      [{ displacement: { x: 0, y: 0, z: 0 }, firstLength: 0.5, secondLength: 0.3 }],
      -0.05,
    );
    assert.equal(neg.status, "feasible");
    assert.ok(neg.nearest !== null && Math.abs(neg.nearest + 0.2) < 1e-11);

    // Every interval endpoint satisfies exact reach L <= ||v - s*n|| <= U, while hole midpoint 0 violates it.
    for (const iv of pos.intervals) {
      for (const s of [iv.least, iv.most]) {
        const d: number = Math.abs(s);
        assert.ok(d >= 0.2 - 1e-11 && d <= 0.8 + 1e-11);
      }
    }
    assert.ok(0 < 0.2);
  });

  test("intersects simultaneous double-support pins and detects unreachable outer radius or degenerate axis", (): void => {
    // Two pins: left foot at (0.3, -0.6, 0), right foot at (-0.3, -0.9, 0), links 0.45 + 0.45 = 0.9.
    // r = 0.3 -> outerRad = sqrt(0.81 - 0.09) = sqrt(0.72) ~= 0.848528.
    // Left feasible: [-0.6 - 0.848528, -0.6 + 0.848528] = [-1.4485, +0.2485].
    // Right feasible: [-0.9 - 0.848528, -0.9 + 0.848528] = [-1.7485, -0.0515].
    // Intersection: [-1.4485, -0.0515], nearest to preferred 0 is -0.051472.
    const both = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
      { x: 0, y: 1, z: 0 },
      { least: -1.0, most: 1.0 },
      [
        { displacement: { x: 0.3, y: -0.6, z: 0 }, firstLength: 0.45, secondLength: 0.45 },
        { displacement: { x: -0.3, y: -0.9, z: 0 }, firstLength: 0.45, secondLength: 0.45 },
      ],
      0,
    );
    assert.equal(both.status, "feasible");
    assert.equal(both.intervals.length, 1);
    const expectedMost: number = -0.9 + Math.sqrt(0.72);
    assert.ok(Math.abs(both.intervals[0]!.least + 1.0) < 1e-11);
    assert.ok(Math.abs(both.intervals[0]!.most - expectedMost) < 1e-11);
    assert.ok(both.nearest !== null && Math.abs(both.nearest - expectedMost) < 1e-11);

    // Unreachable perpendicular offset r = 0.95 > b + c = 0.9 -> unreachable.
    const tooFar = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
      { x: 0, y: 1, z: 0 },
      { least: -10, most: 10 },
      [{ displacement: { x: 0.95, y: 0, z: 0 }, firstLength: 0.45, secondLength: 0.45 }],
    );
    assert.equal(tooFar.status, "unreachable");
    assert.equal(tooFar.nearest, null);

    // Degenerate zero axis -> degenerate_axis.
    const deg = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
      { x: 0, y: 0, z: 0 },
      { least: -1, most: 1 },
      [],
    );
    assert.equal(deg.status, "degenerate_axis");
  });

  test("enforces inner reach holes and original constraints at tiny link lengths", (): void => {
    // Reviewer counterexample: lengths 2e-9 and 1e-9 give inner hole |b - c| = 1e-9.
    // At zero displacement with limits [0, 0], shift s = 0 lies strictly inside the inner hole.
    const zeroHole = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
      { x: 0, y: 1, z: 0 },
      { least: 0, most: 0 },
      [{ displacement: { x: 0, y: 0, z: 0 }, firstLength: 2e-9, secondLength: 1e-9 }],
      0,
    );
    assert.equal(zeroHole.status, "unreachable");
    assert.deepEqual(zeroHole.intervals, []);
    assert.equal(zeroHole.nearest, null);

    // Limits strictly inside the inner hole [-0.5e-9, 0.5e-9] are also unreachable.
    const insideHole = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
      { x: 0, y: 1, z: 0 },
      { least: -0.5e-9, most: 0.5e-9 },
      [{ displacement: { x: 0, y: 0, z: 0 }, firstLength: 2e-9, secondLength: 1e-9 }],
      0,
    );
    assert.equal(insideHole.status, "unreachable");
    assert.deepEqual(insideHole.intervals, []);
    assert.equal(insideHole.nearest, null);

    // Wider limits recover both legal branches [-3e-9, -1e-9] U [1e-9, 3e-9] and satisfy original reach.
    const tinyFeasible = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
      { x: 0, y: 1, z: 0 },
      { least: -1e-8, most: 1e-8 },
      [{ displacement: { x: 0, y: 0, z: 0 }, firstLength: 2e-9, secondLength: 1e-9 }],
      0.5e-9,
    );
    assert.equal(tinyFeasible.status, "feasible");
    assert.equal(tinyFeasible.intervals.length, 2);
    assert.ok(Math.abs(tinyFeasible.intervals[0]!.least + 3e-9) < 1e-20);
    assert.ok(Math.abs(tinyFeasible.intervals[0]!.most + 1e-9) < 1e-20);
    assert.ok(Math.abs(tinyFeasible.intervals[1]!.least - 1e-9) < 1e-20);
    assert.ok(Math.abs(tinyFeasible.intervals[1]!.most - 3e-9) < 1e-20);
    assert.ok(tinyFeasible.nearest !== null && Math.abs(tinyFeasible.nearest - 1e-9) < 1e-20);
    for (const iv of tinyFeasible.intervals) {
      for (const s of [iv.least, iv.most]) {
        const d: number = Math.abs(s);
        assert.ok(d >= 1e-9 - 1e-20 && d <= 3e-9 + 1e-20);
      }
    }

    // Tiny-scale outer radius violation r = 4e-9 > 3e-9 is unreachable.
    const tinyTooFar = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
      { x: 0, y: 1, z: 0 },
      { least: -1, most: 1 },
      [{ displacement: { x: 4e-9, y: 0, z: 0 }, firstLength: 2e-9, secondLength: 1e-9 }],
      0,
    );
    assert.equal(tinyTooFar.status, "unreachable");
    assert.deepEqual(tinyTooFar.intervals, []);
    assert.equal(tinyTooFar.nearest, null);

    // Tiny-scale offset r = 1.5e-9 lies between inner (1e-9) and outer (3e-9): single feasible interval around 0.
    const tinyMid = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
      { x: 0, y: 1, z: 0 },
      { least: -1, most: 1 },
      [{ displacement: { x: 1.5e-9, y: 0, z: 0 }, firstLength: 2e-9, secondLength: 1e-9 }],
      0,
    );
    const expectedHalf: number = Math.sqrt(3e-9 * 3e-9 - 1.5e-9 * 1.5e-9);
    assert.equal(tinyMid.status, "feasible");
    assert.equal(tinyMid.intervals.length, 1);
    assert.ok(Math.abs(tinyMid.intervals[0]!.least + expectedHalf) < 1e-20);
    assert.ok(Math.abs(tinyMid.intervals[0]!.most - expectedHalf) < 1e-20);
    assert.equal(tinyMid.nearest, 0);
    for (const s of [tinyMid.intervals[0]!.least, tinyMid.intervals[0]!.most, tinyMid.nearest]) {
      const d: number = Math.sqrt(1.5e-9 * 1.5e-9 + s * s);
      assert.ok(d >= 1e-9 - 1e-20 && d <= 3e-9 + 1e-20);
    }
  });
});
