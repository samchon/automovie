import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { jet } from "../engineConicHermite/jet";
import { end } from "./end";

const E: number = Math.SQRT2 - 1;
// An ellipse quarter a = 2, b = 3: own end curvature a / b^2 = 2/9.
const a: number = 2;
const b: number = 3;
const own: number = a / (b * b);

test("needs no patch where the shared curvature equals the own", (): void => {
  assert.deepEqual(end(NUMBER, a, b, E, own, own), { success: true, value: null });
});

test("refuses a shared curvature above the own and a shoulder outside (0, 1)", (): void => {
  assert.equal(end(NUMBER, a, b, E, own * 2, own).success, false);
  assert.equal(end(NUMBER, a, b, 1, 0.05, own).success, false);
  assert.equal(end(NUMBER, a, b, 0, 0.05, own).success, false);
});

test("starts at the extent with the shared curvature and meets the ellipse G2", (): void => {
  const made = end(NUMBER, a, b, E, 0.05, own);
  if (!made.success || made.value === null) return assert.fail("no end");
  const patch = made.value;
  assert.equal(patch.extent, a);
  assert.equal(patch.curvature, 0.05);
  assert.deepEqual(patch.points[0], [0, 0]);
  assert.deepEqual(patch.points[3], [1, 1]);
  assert.equal(patch.weights[0], 1);
  assert.equal(patch.weights[3], 1);
  // The joint lies on x^2/a^2 + y^2/b^2 = 1 at the stored angle.
  const x: number = a - patch.deficit;
  const y: number = patch.height;
  assert.ok(Math.abs((x * x) / (a * a) + (y * y) / (b * b) - 1) < 1e-14);
  assert.equal(patch.angle, AutoMovieGeometryMath.atan2(y, x));
  const curvature = (t: number): number => {
    const [, , dx, dy, ddx, ddy] = jet(patch, t);
    return Math.abs(dx * ddy - dy * ddx) / Math.hypot(dx, dy) ** 3;
  };
  assert.ok(Math.abs(curvature(0) / 0.05 - 1) < 1e-9);
  // Ellipse curvature at (a cos q, b sin q): a b / (a^2 sin^2 q + b^2 cos^2 q)^(3/2).
  const cos: number = x / a;
  const sin: number = y / b;
  const ellipse: number = (a * b) / (a * a * sin * sin + b * b * cos * cos) ** 1.5;
  assert.ok(Math.abs(curvature(1) / ellipse - 1) < 1e-6, `${curvature(1)} vs ${ellipse}`);
  // The end tangent runs along the ellipse tangent (-a sin q, b cos q).
  const [, , dx, dy] = jet(patch, 1);
  assert.ok(Math.abs(dx * b * cos - dy * -a * sin) / Math.hypot(dx, dy) < 1e-9);
});

// Exact curvature of the rational quadratic (a, 0), (a, b), (0, b) with weights 1, w, 1 at parameter t.
function conicCurvature(a: number, b: number, w: number, t: number): number {
  const s: number = 1 - t;
  const D: number = s * s + 2 * w * t * s + t * t;
  const D1: number = -2 * s + 2 * w * (s - t) + 2 * t;
  const D2: number = 2 - 4 * w + 2;
  const X: number = a * (s * s + 2 * w * t * s);
  const X1: number = a * (-2 * s + 2 * w * (s - t));
  const X2: number = a * (2 - 4 * w);
  const Y: number = b * (2 * w * t * s + t * t);
  const Y1: number = b * (2 * w * (s - t) + 2 * t);
  const Y2: number = b * (-4 * w + 2);
  const x1: number = (X1 * D - X * D1) / (D * D);
  const y1: number = (Y1 * D - Y * D1) / (D * D);
  const x2: number = (X2 - 2 * x1 * D1 - (X / D) * D2) / D;
  const y2: number = (Y2 - 2 * y1 * D1 - (Y / D) * D2) / D;
  return Math.abs(x1 * y2 - y1 * x2) / Math.hypot(x1, y1) ** 3;
}

test("meets a non-elliptic conic G2 at its native parameter", (): void => {
  for (const [a, b, r] of [[3, 2, 0.2], [2, 3, 0.6], [4, 1, 0.3]] as const) {
    const w: number = r / (1 - r);
    const own: number = a / (2 * w * w * b * b);
    const made = end(NUMBER, a, b, r, own * 0.4, own);
    if (!made.success || made.value === null) return assert.fail(`no end ${a} ${b} ${r}`);
    const patch = made.value;
    const [, , dx, dy, ddx, ddy] = jet(patch, 1);
    const curvature: number = Math.abs(dx * ddy - dy * ddx) / Math.hypot(dx, dy) ** 3;
    const expected: number = conicCurvature(a, b, w, patch.native);
    assert.ok(Math.abs(curvature / expected - 1) < 1e-6, `${a} ${b} ${r}: ${curvature} vs ${expected}`);
  }
});
