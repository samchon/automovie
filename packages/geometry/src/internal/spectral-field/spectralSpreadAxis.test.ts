import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { spectralSpreadAxis } from "./spectralSpreadAxis";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

describe("spectralSpreadAxis", () => {
  test("is the normal of the surface for a direction in it, however it stands", () => {
    assert.deepEqual(spectralSpreadAxis({ x: 1, y: 0, z: 0 }, UP), UP);
    assert.deepEqual(spectralSpreadAxis({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }), { x: 0, y: 0, z: 1 });
    // A surface that leans by the angle of a 3-4-5 triangle, with waves that run down it.
    const axis: IAutoMovieVector3 = spectralSpreadAxis({ x: 0.8, y: -0.6, z: 0 }, { x: 0.6, y: 0.8, z: 0 });
    assert.ok(Math.hypot(axis.x - 0.6, axis.y - 0.8, axis.z) <= 1e-15);
  });

  test("is square to a direction along the normal", () => {
    for (const direction of [UP, { x: 0.6, y: 0.8, z: 0 }, { x: 0, y: 0, z: -1 }]) {
      const axis: IAutoMovieVector3 = spectralSpreadAxis(direction, direction);
      assert.ok(Math.abs(Math.hypot(axis.x, axis.y, axis.z) - 1) <= 1e-15);
      assert.ok(Math.abs(axis.x * direction.x + axis.y * direction.y + axis.z * direction.z) <= 1e-15);
    }
  });

  test("tilts from the normal to stay square to an inclined direction", () => {
    // (0, 1, 0) minus its projection on (1, 1, 0) / sqrt 2 is (-1, 1, 0) / 2.
    const axis: IAutoMovieVector3 = spectralSpreadAxis({
      x: Math.SQRT1_2,
      y: Math.SQRT1_2,
      z: 0,
    }, UP);
    assert.ok(Math.abs(axis.x + Math.SQRT1_2) <= 1e-15);
    assert.ok(Math.abs(axis.y - Math.SQRT1_2) <= 1e-15);
    assert.equal(axis.z, 0);
  });
});
