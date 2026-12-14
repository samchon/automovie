import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareBilinearBox } from "./prepareBilinearBox";

describe("prepareBilinearBox", () => {
  const box = prepareBilinearBox([
    { min: -90, max: 90 },
    { min: -45, max: 45 },
  ]);

  test("keeps only the clipped reference for a zero matrix", () => {
    assert.deepEqual(box(0, 0, 0, 0, 10, 100), [10, 45]);
  });

  test("lists the reference, the top singular pair, then the corners", () => {
    // The identity scores cos((x - y) / 2): both SVD phases are zero.
    const points = box(1, 0, 0, 1, 10, 100);
    assert.ok(points !== null);
    assert.deepEqual(
      points.slice(0, 12),
      [10, 45, 0, 0, -90, -45, -90, 45, 90, -45, 90, 45],
    );
  });

  test("adds each boundary's sinusoidal maximum that lies inside the box", () => {
    // On y = -45 the identity peaks at x = -45, and on y = 45 at x = 45; the
    // x boundaries' peaks y = -/+90 fall outside [-45, 45].
    const points = box(1, 0, 0, 1, 10, 100);
    assert.ok(points !== null);
    const pairs: [number, number][] = [];
    for (let offset = 0; offset < points.length; offset += 2)
      pairs.push([points[offset]!, points[offset + 1]!]);
    for (const [x, y] of [
      [-45, -45],
      [45, 45],
    ] as const)
      assert.ok(
        pairs.some(
          ([px, py]) => Math.abs(px - x) < 1e-12 && Math.abs(py - y) < 1e-12,
        ),
      );
    assert.ok(pairs.every(([, py]) => py >= -45 && py <= 45));
  });

  test("refuses a box whose whole-turn index is unrepresentable", () => {
    const wide = prepareBilinearBox([
      { min: -1e300, max: 1e300 },
      { min: -45, max: 45 },
    ]);
    assert.equal(wide(0, 0, 0, 0, 0, 0), null);
  });

  test("reduces a 1-DOF hinge box (y in [0, 0]) to anchor, interior peak, and endpoints", () => {
    const hinge = prepareBilinearBox([
      { min: 0, max: 145 },
      { min: 0, max: 0 },
    ]);
    // Target peak at x = 60 deg: cos(30) = sqrt(3)/2, sin(30) = 1/2.
    const points = hinge(Math.sqrt(3) / 2, 0.3, 0.5, -0.2, 20, 0);
    assert.ok(points !== null);
    assert.equal(points.length, 8);
    assert.equal(points[0], 20);
    assert.equal(points[1], 0);
    assert.ok(Math.abs(points[2]! - 60) < 1e-12);
    assert.equal(points[3], 0);
    assert.deepEqual(points.slice(4), [0, 0, 145, 0]);
  });
});
