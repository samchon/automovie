import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pointVelocity } from "./pointVelocity";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) < 1e-12, `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

test("a point of a turning link has the velocity of its circle", (): void => {
  const sample = { frames: Float64Array.of(0, 1, 0, 0, 0, 0, 1), velocities: Float64Array.of(1, 0, 0, 0, 90, 0) };
  near(pointVelocity(sample, 0, { x: 0.5, y: 1, z: 0 })!, { x: 1, y: 0, z: -Math.PI / 4 });
  // The axis itself moves with the origin alone.
  near(pointVelocity(sample, 0, { x: 0, y: 7, z: 0 })!, { x: 1, y: 0, z: 0 });
  assert.equal(pointVelocity({ ...sample, velocities: null }, 0, { x: 0, y: 0, z: 0 }), null);
});
