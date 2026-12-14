import { vclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieArcLengthJet } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanWebCurve } from "./AutoMovieHumanWebCurve";

type V = AutoMovieVector3Tuple;

const near = (a: readonly number[], b: readonly number[], eps: number): boolean =>
  vclose({ x: a[0]!, y: a[1]!, z: a[2]! }, { x: b[0]!, y: b[1]!, z: b[2]! }, eps);
const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;

/**
 * The curve readings a web's surface takes.
 *
 * Scenarios:
 *
 * 1. Three samples of a quadratic curve a step `H` apart give its exact
 *    tangent and curvature vector; read the other way, the tangent turns and
 *    the curvature stays.
 * 2. A curve read by depth returns its own point where it first reaches each
 *    depth, holds its start below zero, runs on along its end tangent past
 *    its end, and reaches a saddle's first depths at their square root.
 */
describe("AutoMovieHumanWebCurve", (): void => {
  test("reads a quadratic curve's exact jet at its ring", (): void => {
    const [A, B, C]: V[] = [[4, -2, 9], [3, 1, -2], [0.5, -1.5, 2]];
    const P = (u: number): V => [0, 1, 2].map((k: number): number => A[k]! + B[k]! * u + C[k]! * u * u) as V;
    const H: number = AutoMovieHumanWebCurve.H;
    // The curvature vector of P at 0: (P'' minus its tangential part) / |P'|^2.
    const speed: number = Math.hypot(...B);
    const T: V = B.map((v: number): number => v / speed) as V;
    const second: V = C.map((v: number): number => 2 * v) as V;
    const kappa: V = second.map((v: number, k: number): number => (v - dot(second, T) * T[k]!) / (speed * speed)) as V;
    const entering: IAutoMovieArcLengthJet = AutoMovieHumanWebCurve.leaving(P(0), P(H), P(2 * H), 1);
    assert.ok(near(entering.point, A, 0));
    assert.ok(near(entering.tangent, T, 1e-12));
    assert.ok(near(entering.curvature, kappa, 1e-10));
    const leaving: IAutoMovieArcLengthJet = AutoMovieHumanWebCurve.leaving(P(0), P(H), P(2 * H), -1);
    assert.ok(near(leaving.tangent, T.map((v: number): number => -v), 1e-12));
    assert.ok(near(leaving.curvature, kappa, 1e-10));
  });

  test("reads a curve by its depth along a direction", (): void => {
    const helix = (u: number): V => [30 * u, 10 * Math.sin(3 * u), 5 * u * u];
    const depth = AutoMovieHumanWebCurve.sampled(helix, [1, 0, 0]);
    for (const u of [0.013, 0.4, 0.77, 0.999]) assert.ok(near(depth(30 * u), helix(u), 1e-7));
    assert.deepEqual(depth(-3), helix(0));
    const past: V = depth(36);
    assert.ok(Math.abs(past[0] - 36) < 1e-9);

    // Depth rises to 40 and falls back: the first reach of 20 is at sin(pi u) = 1/2.
    const arch = (u: number): V => [40 * Math.sin(Math.PI * u), 20 * u, -3];
    assert.ok(near(AutoMovieHumanWebCurve.sampled(arch, [1, 0, 0])(20), arch(1 / 6), 1e-7));

    // A saddle's column leaves across the direction, so depth g lies at u = sqrt(g).
    const saddle = (u: number): V => [u * u, u, 2];
    const across = AutoMovieHumanWebCurve.sampled(saddle, [1, 0, 0]);
    for (const g of [1e-4, 0.01, 0.36]) assert.ok(near(across(g), [g, Math.sqrt(g), 2], 1e-6));
  });
});
