import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { faceHumanEyeball } from "./faceHumanEyeball";

const near = (actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void =>
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]!) < 1e-9, `${actual} is not ${expected}`));

test("a margin on the eyeball goes straight in", (): void => {
  near(faceHumanEyeball([0, 0, 0], 1), [0, 0, 1]);
  near(faceHumanEyeball([0.3, 0, 0.4], 1), [0.6, 0, 0.8]);
  near(faceHumanEyeball([0.6, 0, 0.8], 1), [0.6, 0, 0.8]);
  near(faceHumanEyeball([0, 0, 1.3], 1), [0, 0, 1]);
});

test("the margin touches the scleral ellipsoid tangentially or lies on the corneal dome", () => {
  for (const axial of [10, 13]) {
    const radius = 12;
    const from: AutoMovieVector3Tuple = [14, 3, 4];
    const [x, y, z] = faceHumanEyeball(from, radius, axial);
    const normal: AutoMovieVector3Tuple = [x / radius, y / radius, z / axial];
    const at: AutoMovieVector3Tuple = [x * radius, y * radius, z * axial];
    assert.ok(Math.abs(x * x + y * y + z * z - 1) < 1e-9);
    const dot = normal.reduce((sum, n, i) => sum + n * (from[i]! - at[i]!), 0);
    assert.ok(Math.abs(dot) < 1e-9);
    const on: AutoMovieVector3Tuple = [0, 3, axial + 1];
    const toward = faceHumanEyeball(on, radius, axial, on[2]);
    assert.ok(Math.abs(toward[1] * radius * on[2] - toward[2] * axial * on[1]) < 1e-9);
  }
});

test("a margin beyond the eyeball goes to where it sees the eyeball end", (): void => {
  near(faceHumanEyeball([5, 0, 0], 3), [0.6, 0, 0.8]);
  const margins: readonly AutoMovieVector3Tuple[] = [
    [1 + Number.EPSILON, 0, 0], [2, 0, 0], [-1.5, 0.4, -0.3], [1.2, -0.2, 0.7],
  ];
  for (const from of margins) {
    const way: AutoMovieVector3Tuple = faceHumanEyeball([...from], 1);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(...way) - 1) < 1e-9);
    // The line of sight touches the ball, square to the radius there.
    assert.ok(Math.abs(way.reduce((sum, value, i) => sum + value * (from[i]! - value), 0)) < 1e-9);
    assert.ok(way[2] > from[2] / AutoMovieGeometryMath.hypot(...from));
  }
});
