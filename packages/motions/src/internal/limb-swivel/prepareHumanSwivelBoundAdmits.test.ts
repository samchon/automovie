import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanSwivelBound } from "@automovie/interface";

import { prepareHumanSwivelBoundAdmits } from "./prepareHumanSwivelBoundAdmits";

// Shoulder at origin, upper = 0.3 m, lower = 0.3 m.
// For wrist at (0, 0, 0.36): elbow circle sits at z = 0.18 with radius sqrt(0.09 - 0.0324) = 0.24 m.
const ARM: IAutoMovieMotionHumanSwivelBound.IArm = {
  shoulder: { x: 0, y: 0, z: 0 },
  upper: 0.3,
  lower: 0.3,
};

describe("prepareHumanSwivelBoundAdmits", () => {
  test("refuses singular or out-of-reach wrist points and admits reachable open-circle points", () => {
    const unrestricted = prepareHumanSwivelBoundAdmits(ARM, []);
    assert.equal(unrestricted({ x: 0, y: 0, z: 0 }), false);
    assert.equal(unrestricted({ x: 0, y: 0, z: 0.6 }), false);
    assert.equal(unrestricted({ x: 0, y: 0, z: 0.7 }), false);
    assert.equal(unrestricted({ x: 0, y: 0, z: 0.36 }), true);
    // Vertical reach axis exercises the |line.y| >= 0.9 basis fallback.
    assert.equal(unrestricted({ x: 0, y: 0.36, z: 0 }), true);
  });

  test("admits partial half-plane exclusions and refuses when half-planes cover the whole swivel circle", () => {
    // Bound keeps dot(normal, elbow - point) >= margin; normal (0, -1, 0), point 0, margin 0 requires y <= 0.
    const lowerHalfOnly = prepareHumanSwivelBoundAdmits(ARM, [
      { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: -1, z: 0 }, margin: 0 },
    ]);
    assert.equal(lowerHalfOnly({ x: 0, y: 0, z: 0.36 }), true);

    // Requiring both y <= -0.1 and y >= 0.1 leaves no feasible swivel arc.
    const impossible = prepareHumanSwivelBoundAdmits(ARM, [
      { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: -1, z: 0 }, margin: 0.1 },
      { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 }, margin: 0.1 },
    ]);
    assert.equal(impossible({ x: 0, y: 0, z: 0.36 }), false);
  });
});
