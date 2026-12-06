import type { IAutoMovieQuaternion } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { plantingYaw } from "./plantingYaw";

function assertYaw(actual: IAutoMovieQuaternion, y: number, w: number): void {
  assert.equal(actual.x, 0);
  assert.equal(actual.z, 0);
  assert.ok(nclose(actual.y, y, 1e-15), `y = ${actual.y}`);
  assert.ok(nclose(actual.w, w, 1e-15), `w = ${actual.w}`);
}

test("maps sample zero to identity", () => {
  assertYaw(plantingYaw(0, 1), 0, 1);
});

test("turns a first-half sample on the rational circle", () => {
  // u = 0.5: cos = (1 - 1/4) / (5/4) = 0.6 and sin = 1 / (5/4) = 0.8.
  assertYaw(plantingYaw(0.25, 1), 0.8, 0.6);
});

test("lifts a second-half sample by a quarter turn into a nonnegative w", () => {
  // half = 1, u = 0.5: (w, y) = (-0.8, 0.6), negated to w >= 0.
  assertYaw(plantingYaw(0.75, 1), -0.6, 0.8);
});

test("blends toward identity by the jitter fraction before normalizing", () => {
  // amount 1/2 at u = 0.5: (y, w) = (0.4, 0.8) over |.| = sqrt(0.8).
  const length: number = Math.sqrt(0.16 + 0.64);
  assertYaw(plantingYaw(0.25, 0.5), 0.4 / length, 0.8 / length);
  assertYaw(plantingYaw(0.25, 0), 0, 1);
});
