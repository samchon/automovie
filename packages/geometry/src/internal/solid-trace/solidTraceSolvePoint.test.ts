import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidTraceLawOf } from "./solidTraceLawOf";
import { solidTraceSolvePoint } from "./solidTraceSolvePoint";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

describe("solidTraceSolvePoint", () => {
  const R: number = 2;
  const t: number = 0.7;
  const a: IAutoMovieSolidSurface.IJet = {
    p: [R * Math.cos(t), R * Math.sin(t), 0],
    u: [0, 0, 1],
    v: [-R * Math.sin(t), R * Math.cos(t), 0],
    uu: [0, 0, 0],
    uv: [0, 0, 0],
    vv: [-R * Math.cos(t), -R * Math.sin(t), 0],
  };
  const b: IAutoMovieSolidSurface.IJet = { p: a.p, u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] };
  const x: [number, number, number, number] = [0, t, a.p[0], a.p[1]];

  test("reads the circle's rates, second derivative and the right angle between a cylinder and a plane", () => {
    const point = solidTraceSolvePoint(a, b, solidTraceLawOf({ kind: "phase" })!, t, x, 3)!;
    assert.deepEqual([point.t, point.face, point.s, point.phi, point.y, point.theta], [t, 3, ...x]);
    // On the circle phi = t: ds = 0, dphi = 1, dy = -R sin t, dtheta = R cos t.
    const expected: number[] = [0, 1, -R * Math.sin(t), R * Math.cos(t)];
    point.rate.forEach((r: number, k: number): void => assert(Math.abs(r - expected[k]!) < 1e-12));
    // The curve's acceleration points to the axis with magnitude R.
    point.second.forEach((c: number, k: number): void => assert(Math.abs(c - [-R * Math.cos(t), -R * Math.sin(t), 0][k]!) < 1e-12));
    assert(Math.abs(point.angle - Math.PI / 2) < 1e-12);
  });

  test("records a singular first rate", () => {
    const flat: IAutoMovieSolidSurface.IJet = { ...b };
    const observation = { meeting: null, trial: null } as never;
    assert.equal(solidTraceSolvePoint(flat, b, solidTraceLawOf({ kind: "phase" })!, t, x, 0, observation), null);
    assert.equal((observation as { failure: { reason: string } }).failure.reason, "singular-first-rate");
  });
});
